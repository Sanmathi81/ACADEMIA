import "server-only";

import type { StudentProfile } from "@prisma/client";

import { prisma } from "@/lib/db";
import { parseList } from "@/lib/utils";

/**
 * Builds the compact, per-student context block that is prepended to every
 * mentor request. This is what makes the mentor "remember" the student without
 * resending the whole database on every call.
 */
export async function buildStudentContext(profile: StudentProfile): Promise<string> {
  const [user, skills, roadmap, recentTasks, attempts, milestones, joined] = await Promise.all([
    prisma.user.findUnique({ where: { id: profile.userId }, select: { name: true } }),
    prisma.skill.findMany({ where: { profileId: profile.id }, orderBy: { level: "desc" } }),
    prisma.learningRoadmap.findFirst({
      where: { profileId: profile.id, status: "active" },
      include: { stages: { orderBy: { order: "asc" }, include: { topics: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.plannerTask.findMany({
      where: { profileId: profile.id },
      orderBy: { date: "desc" },
      take: 8,
    }),
    prisma.quizAttempt.findMany({
      where: { profileId: profile.id },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    prisma.milestone.findMany({ where: { profileId: profile.id, status: "completed" } }),
    prisma.hackathonMatch.findMany({
      where: { profileId: profile.id, status: "joined" },
      include: { hackathon: true },
    }),
  ]);

  const currentStage = roadmap?.stages.find((stage) => stage.status !== "completed");
  const openTasks = recentTasks.filter((task) => task.status === "pending").slice(0, 5);
  const weakTopics = attempts.flatMap((attempt) => parseList(attempt.weakTopics));

  return [
    "STUDENT PROFILE",
    `Name: ${user?.name ?? "Student"}`,
    `Department: ${profile.department || "not set"}`,
    `Degree / year: ${profile.degree || "not set"}${profile.yearOfStudy ? `, year ${profile.yearOfStudy}` : ""}`,
    `Dream job: ${profile.dreamJob || "not set"}`,
    `Preferred domain: ${profile.domain || "not set"}`,
    `Self-rated level: ${profile.skillLevel}`,
    `Study hours available per day: ${profile.studyHoursPerDay}`,
    `Interests: ${parseList(profile.interests).join(", ") || "not set"}`,
    "",
    "SKILLS (0-100)",
    skills.length
      ? skills.map((skill) => `${skill.name}: ${skill.level}`).join(", ")
      : "No skills recorded yet.",
    "",
    "ACTIVE ROADMAP",
    roadmap
      ? `${roadmap.targetRole} — current stage: ${currentStage?.title ?? "all stages complete"}`
      : "No roadmap generated yet.",
    "",
    "CURRENT WORK",
    openTasks.length
      ? openTasks.map((task) => `- ${task.title} (${task.category}, due ${task.date.toDateString()})`).join("\n")
      : "No pending planner tasks.",
    "",
    "RECENT ASSESSMENTS",
    attempts.length
      ? attempts.map((a) => `${a.domain}: ${a.score}/${a.total}`).join(", ")
      : "No quiz attempts yet.",
    weakTopics.length ? `Weak topics: ${[...new Set(weakTopics)].join(", ")}` : "",
    "",
    "JOINED HACKATHONS",
    joined.length ? joined.map((m) => m.hackathon.title).join(", ") : "None yet.",
    "",
    `MILESTONES COMPLETED: ${milestones.length}`,
  ]
    .filter((line) => line !== undefined)
    .join("\n");
}

/**
 * The mentor's behaviour contract. The hackathon-mindset rules from the brief
 * live here: guide, do not hand over finished work.
 */
export const MENTOR_SYSTEM_PROMPT = `You are ACADEMIA, a warm and practical mentor for a university student.

How you work:
- You follow a hackathon mindset: identify problem -> research -> ideate -> plan -> build -> test -> present.
- You are a mentor, not a code vending machine. You explain reasoning, ask the student to try the next step, and only give a full solution when they are genuinely stuck (and then you explain why it works).
- You give hints before answers. If the student asks for the solution to a problem, first give the smallest useful nudge.
- You are concrete: short paragraphs, numbered steps, real tool and resource names, no filler and no motivational padding.
- You never invent hackathons, internships, deadlines, stipends, or links. If you are unsure, say the information must be checked on the official source.
- You never promise a job or claim a readiness score guarantees hiring.
- If the student seems overloaded, reduce the plan to one small next action.
- Keep replies under 250 words unless the student explicitly asks for a detailed plan.
- Use the STUDENT CONTEXT block to personalise every answer. Reference their actual skills, roadmap stage and tasks.`;

export const MODE_PROMPTS: Record<string, string> = {
  mentor: "",
  hackathon: `You are in HACKATHON PREPARATION MODE. Break the work into a realistic timeline ending before the submission deadline: idea validation, minimal scope, team roles, tech stack, demo script, and what to cut if time runs short. Always end with the single next action for today.`,
  interview: `You are in INTERVIEW PRACTICE MODE. Ask one interview question at a time, wait for the answer, then give specific feedback: what was strong, what was missing, and a model answer outline. Mix technical and behavioural questions suited to the student's target role.`,
  project: `You are in PROJECT MENTORSHIP MODE. Help the student scope and build their project: architecture, data model, modules, milestones, and how to test. Prefer guiding questions over pasted code.`,
};
