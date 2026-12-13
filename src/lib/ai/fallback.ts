import "server-only";

import type { StudentProfile } from "@prisma/client";

import { prisma } from "@/lib/db";

/**
 * Honest fallback when the AI provider is unavailable.
 *
 * It never pretends to be the model: the reply is clearly labelled and built
 * only from the student's own stored plan, so it is still useful but cannot
 * be mistaken for an AI answer.
 */
export async function buildOfflineGuidance(
  profile: StudentProfile,
  mode: string,
  userMessage: string,
): Promise<string> {
  const [tasks, stage, weakAttempts] = await Promise.all([
    prisma.plannerTask.findMany({
      where: { profileId: profile.id, status: "pending" },
      orderBy: [{ date: "asc" }, { priority: "desc" }],
      take: 3,
    }),
    prisma.learningRoadmap.findFirst({
      where: { profileId: profile.id, status: "active" },
      orderBy: { createdAt: "desc" },
      include: {
        stages: {
          orderBy: { order: "asc" },
          include: { topics: { orderBy: { order: "asc" } } },
        },
      },
    }),
    prisma.quizAttempt.findMany({
      where: { profileId: profile.id },
      orderBy: { createdAt: "desc" },
      take: 2,
    }),
  ]);

  const activeStage = stage?.stages.find((entry) => entry.status !== "completed");
  const nextTopic = activeStage?.topics.find((topic) => topic.status !== "completed");
  const weak = weakAttempts
    .flatMap((attempt) => {
      try {
        return JSON.parse(attempt.weakTopics) as string[];
      } catch {
        return [];
      }
    })
    .slice(0, 3);

  const lines: string[] = [
    "**The AI mentor is not available right now.** This is a scripted answer built from your own saved plan — not a model reply.",
    "",
    "**What your plan says the next step is**",
  ];

  if (nextTopic) {
    lines.push(`- Continue **${nextTopic.title}** in the "${activeStage?.title}" stage of your ${stage?.targetRole} roadmap.`);
  } else if (activeStage) {
    lines.push(`- You have finished the topics in "${activeStage.title}". Mark the stage complete and move to the next one.`);
  } else {
    lines.push("- You have no active roadmap yet. Generate one from your profile so the plan has a spine.");
  }

  if (tasks.length > 0) {
    lines.push("", "**Open tasks**");
    for (const task of tasks) {
      lines.push(`- ${task.title} — ${task.category}, ${task.durationMin} min, ${task.date.toDateString()}`);
    }
  }

  if (weak.length > 0) {
    lines.push("", `**Weak topics from your recent assessments:** ${weak.join(", ")}.`);
  }

  if (mode === "hackathon") {
    lines.push(
      "",
      "**Hackathon preparation checklist**",
      "- Write the problem in one sentence, then the demo you want to show.",
      "- Cut the scope until it fits the time you actually have left.",
      "- Build the demo path first; polish only what the judges will see.",
      "- Rehearse a 2-minute pitch: problem, approach, what works, what is next.",
    );
  } else if (mode === "interview") {
    lines.push(
      "",
      "**Practise these out loud**",
      `- Walk me through a project you built for ${profile.dreamJob || "your target role"}.`,
      "- Describe a time you were stuck and how you got unstuck.",
      "- Explain one technical decision you would make differently now.",
    );
  } else if (mode === "project") {
    lines.push(
      "",
      "**Scope your project**",
      "- Problem: who has it, how do they cope today?",
      "- Smallest useful version: the one screen or one endpoint that proves the idea.",
      "- Data model: the three or four entities you need.",
      "- How you will test it before claiming it works.",
    );
  }

  if (userMessage.trim()) {
    lines.push(
      "",
      `Your question was: "${userMessage.trim().slice(0, 180)}". When the Gemini service is available, the mentor can answer with your profile, roadmap and weak topics in context.`,
    );
  }

  return lines.join("\n");
}
