"use server";

import { revalidatePath } from "next/cache";

import { getProfileOrThrow } from "@/lib/auth";
import { prisma } from "@/lib/db";

/** Records an arena attempt so weak areas can be tracked over time. */
export async function recordChallengeAction(input: {
  questionId: string;
  selectedIndex: number;
  hintsUsed: number;
}): Promise<{ correct: boolean; explanation: string; correctIndex: number } | { error: string }> {
  const { profile } = await getProfileOrThrow();

  const question = await prisma.quizQuestion.findUnique({ where: { id: input.questionId } });
  if (!question) return { error: "That challenge is no longer available." };

  const correct = question.correctIndex === input.selectedIndex;

  await prisma.challengeAttempt.create({
    data: {
      profileId: profile.id,
      questionId: question.id,
      hintsUsed: Math.max(0, Math.min(5, input.hintsUsed)),
      solved: correct,
      answer: String(input.selectedIndex),
    },
  });

  await prisma.progressRecord.create({
    data: {
      profileId: profile.id,
      metric: "skill_points",
      value: correct ? 2 : 1,
      note: `Arena: ${question.topic}`,
    },
  });

  revalidatePath("/arena");

  return { correct, explanation: question.explanation, correctIndex: question.correctIndex };
}
