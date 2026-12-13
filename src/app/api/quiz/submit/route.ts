import { NextResponse } from "next/server";
import { z } from "zod";

import { getProfileOrThrow } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { syncMilestones } from "@/lib/milestones";

/**
 * Grades a quiz on the server. Correct answers are never sent to the browser
 * before submission, so the assessment cannot be read out of the page source.
 */

const bodySchema = z.object({
  domain: z.string().min(1),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  answers: z
    .array(z.object({ questionId: z.string().min(1), selectedIndex: z.number().int().min(0).max(10) }))
    .min(1, "Answer at least one question"),
});

export async function POST(request: Request) {
  let profile;
  try {
    ({ profile } = await getProfileOrThrow());
  } catch {
    return NextResponse.json({ error: "You need to sign in first." }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid submission." },
      { status: 400 },
    );
  }

  const { domain, difficulty, answers } = parsed.data;
  const ids = answers.map((answer) => answer.questionId);

  // Only questions that really belong to this quiz are considered.
  const questions = await prisma.quizQuestion.findMany({
    where: { id: { in: ids }, domain, difficulty },
  });

  if (questions.length === 0) {
    return NextResponse.json({ error: "Those questions are no longer available." }, { status: 400 });
  }

  const byId = new Map(questions.map((question) => [question.id, question]));
  const graded = answers
    .filter((answer) => byId.has(answer.questionId))
    .map((answer) => {
      const question = byId.get(answer.questionId)!;
      const correct = question.correctIndex === answer.selectedIndex;
      return {
        questionId: question.id,
        topic: question.topic,
        prompt: question.prompt,
        options: JSON.parse(question.options) as string[],
        selectedIndex: answer.selectedIndex,
        correctIndex: question.correctIndex,
        correct,
        explanation: question.explanation,
        hint: question.hint,
      };
    });

  const score = graded.filter((entry) => entry.correct).length;
  const weakTopics = [...new Set(graded.filter((entry) => !entry.correct).map((entry) => entry.topic))];

  const attempt = await prisma.quizAttempt.create({
    data: {
      profileId: profile.id,
      domain,
      difficulty,
      score,
      total: graded.length,
      weakTopics: JSON.stringify(weakTopics),
      answers: {
        create: graded.map((entry) => ({
          questionId: entry.questionId,
          selectedIndex: entry.selectedIndex,
          correct: entry.correct,
          topic: entry.topic,
        })),
      },
    },
  });

  // Correct topics give a small, evidence-based bump to matching skills.
  if (score > 0) {
    const skills = await prisma.skill.findMany({ where: { profileId: profile.id } });
    for (const topic of new Set(graded.filter((entry) => entry.correct).map((entry) => entry.topic))) {
      const match = skills.find((skill) =>
        topic.toLowerCase().includes(skill.name.toLowerCase()),
      );
      if (match) {
        await prisma.skill.update({
          where: { id: match.id },
          data: { level: Math.min(100, match.level + 2) },
        });
      }
    }
  }

  await prisma.progressRecord.create({
    data: {
      profileId: profile.id,
      metric: "quiz_score",
      value: graded.length ? Math.round((score / graded.length) * 100) : 0,
      note: `${domain} · ${difficulty}`,
    },
  });

  await syncMilestones(profile.id);

  return NextResponse.json({
    attemptId: attempt.id,
    score,
    total: graded.length,
    percent: graded.length ? Math.round((score / graded.length) * 100) : 0,
    weakTopics,
    results: graded,
    recommended: weakTopics.length
      ? weakTopics.map((topic) => `Revisit "${topic}" in your roadmap, then retake this set.`)
      : ["Solid round. Move up a difficulty level or try a different domain."],
  });
}
