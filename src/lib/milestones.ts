import "server-only";

import { prisma } from "@/lib/db";
import { buildReadinessReport } from "@/lib/readiness";

/**
 * Milestones reward consistency and improvement, not just high scores.
 * Definitions live here; `syncMilestones` recalculates progress from real data.
 */

export type MilestoneDefinition = {
  key: string;
  title: string;
  description: string;
  category: "learning" | "project" | "quiz" | "hackathon" | "internship" | "career";
  target: number;
};

export const MILESTONE_DEFINITIONS: MilestoneDefinition[] = [
  {
    key: "profile-complete",
    title: "Complete your profile",
    description: "Add your department, dream job and available study hours so every recommendation fits you.",
    category: "career",
    target: 1,
  },
  {
    key: "first-roadmap",
    title: "Generate your learning roadmap",
    description: "Turn your target role into an ordered set of stages you can work through.",
    category: "learning",
    target: 1,
  },
  {
    key: "first-quiz",
    title: "Finish your first assessment",
    description: "A baseline score is more useful than a perfect one — it tells us where to start.",
    category: "quiz",
    target: 1,
  },
  {
    key: "quiz-consistency",
    title: "Complete five assessments",
    description: "Repeat practice is what moves a score, not a single lucky attempt.",
    category: "quiz",
    target: 5,
  },
  {
    key: "quiz-mastery",
    title: "Score 80% or higher in any assessment",
    description: "Prove you can hold a topic under pressure.",
    category: "quiz",
    target: 1,
  },
  {
    key: "interview-practice",
    title: "Three interview practice rounds",
    description: "Interviewing is a skill you practise, not a talent you have.",
    category: "career",
    target: 3,
  },
  {
    key: "task-momentum",
    title: "Complete ten planner tasks",
    description: "Small consistent effort beats an occasional heroic sprint.",
    category: "learning",
    target: 10,
  },
  {
    key: "skills-tracked",
    title: "Track five skills",
    description: "You cannot improve what you do not measure.",
    category: "learning",
    target: 5,
  },
  {
    key: "first-project",
    title: "Finish your first project",
    description: "A finished, documented project is worth more than five half-started ones.",
    category: "project",
    target: 1,
  },
  {
    key: "three-projects",
    title: "Three completed projects",
    description: "Enough portfolio depth for a first internship conversation.",
    category: "project",
    target: 3,
  },
  {
    key: "hackathon-joined",
    title: "Join a hackathon",
    description: "Pick one from your weekly discovery and commit to it.",
    category: "hackathon",
    target: 1,
  },
  {
    key: "hackathon-submitted",
    title: "Submit a hackathon project",
    description: "Submitting something imperfect teaches more than withdrawing.",
    category: "hackathon",
    target: 1,
  },
  {
    key: "internship-applied",
    title: "Apply to an internship",
    description: "One careful application beats ten careless ones.",
    category: "internship",
    target: 1,
  },
  {
    key: "readiness-50",
    title: "Reach 50% readiness",
    description: "A steady climb through the readiness areas.",
    category: "career",
    target: 50,
  },
];

export async function syncMilestones(profileId: string): Promise<void> {
  const profile = await prisma.studentProfile.findUnique({ where: { id: profileId } });
  if (!profile) return;

  const [attempts, tasks, projects, hackathons, applications, skills] = await Promise.all([
    prisma.quizAttempt.findMany({ where: { profileId } }),
    prisma.plannerTask.findMany({ where: { profileId, status: "completed" } }),
    prisma.project.findMany({ where: { profileId, status: "completed" } }),
    prisma.hackathonMatch.findMany({ where: { profileId }, include: { hackathon: true } }),
    prisma.application.findMany({ where: { profileId } }),
    prisma.skill.findMany({ where: { profileId } }),
  ]);

  const interviewAttempts = attempts.filter((attempt) =>
    ["interview", "aptitude", "reasoning"].includes(attempt.domain.toLowerCase()),
  );

  const readiness = await buildReadinessReport(profile);

  const current: Record<string, number> = {
    "profile-complete": profile.onboarded && profile.dreamJob ? 1 : 0,
    "first-roadmap": (await prisma.learningRoadmap.count({ where: { profileId } })) > 0 ? 1 : 0,
    "first-quiz": attempts.length,
    "quiz-consistency": attempts.length,
    "quiz-mastery": attempts.some((attempt) => attempt.total > 0 && attempt.score / attempt.total >= 0.8)
      ? 1
      : 0,
    "interview-practice": interviewAttempts.length,
    "task-momentum": tasks.length,
    "skills-tracked": skills.length,
    "first-project": projects.length,
    "three-projects": projects.length,
    "hackathon-joined": hackathons.filter((match) => match.status === "joined").length,
    "hackathon-submitted": applications.filter((app) => app.kind === "hackathon").length,
    "internship-applied": applications.filter((app) => app.kind === "internship").length,
    "readiness-50": readiness.overall,
  };

  const completedKeys = new Set<string>();

  for (const definition of MILESTONE_DEFINITIONS) {
    const value = Math.min(definition.target, current[definition.key] ?? 0);
    const done = value >= definition.target;
    if (done) completedKeys.add(definition.key);

    await prisma.milestone.upsert({
      where: { profileId_key: { profileId, key: definition.key } },
      create: {
        profileId,
        key: definition.key,
        title: definition.title,
        description: definition.description,
        category: definition.category,
        target: definition.target,
        current: value,
        status: done ? "completed" : "upcoming",
        completedAt: done ? new Date() : null,
      },
      update: {
        current: value,
        status: done ? "completed" : "upcoming",
        completedAt: done ? new Date() : null,
      },
    });
  }

  // Exactly one milestone is "current": the first not-yet-completed one.
  const milestones = await prisma.milestone.findMany({
    where: { profileId },
  });
  const milestonesByKey = new Map(milestones.map((milestone) => [milestone.key, milestone]));

  let marked = false;
  for (const definition of MILESTONE_DEFINITIONS) {
    const milestone = milestonesByKey.get(definition.key);
    if (!milestone || milestone.status === "completed") continue;

    const nextStatus = marked ? "upcoming" : "current";
    marked = true;
    if (milestone.status !== nextStatus) {
      await prisma.milestone.update({ where: { id: milestone.id }, data: { status: nextStatus } });
    }
  }
}

export type MilestoneSummary = {
  completed: number;
  total: number;
  percent: number;
};

export async function milestoneSummary(profileId: string): Promise<MilestoneSummary> {
  const [total, completed] = await Promise.all([
    prisma.milestone.count({ where: { profileId } }),
    prisma.milestone.count({ where: { profileId, status: "completed" } }),
  ]);
  return {
    completed,
    total,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}
