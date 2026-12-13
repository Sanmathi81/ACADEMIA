"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { detectTrack } from "@/lib/domain";
import { generateSchedule } from "@/lib/planner";
import { syncMilestones } from "@/lib/milestones";
import { buildRoadmapForTrack, LEVEL_INDEX } from "@/lib/roadmaps";

export type OnboardingState = { error?: string; fieldErrors?: Record<string, string> } | null;

const onboardingSchema = z.object({
  department: z.string().trim().min(2, "Tell us your department").max(80),
  degree: z.string().trim().min(2, "Tell us your degree").max(80),
  yearOfStudy: z.coerce.number().int().min(1, "Year must be 1–5").max(5, "Year must be 1–5"),
  college: z.string().trim().max(120).optional().default(""),
  dreamJob: z.string().trim().min(2, "Your target role is what everything is built around").max(80),
  domain: z.string().trim().min(2, "Choose a domain").max(80),
  skillLevel: z.enum(["beginner", "intermediate", "advanced"]),
  studyHoursPerDay: z.coerce.number().int().min(1, "At least one hour").max(10, "Keep it realistic — 10 hours max"),
  preferredStudyTime: z.enum(["morning", "afternoon", "evening", "night"]),
  location: z.string().trim().max(80).optional().default(""),
  workMode: z.enum(["remote", "onsite", "hybrid", "any"]),
  interests: z.string().trim().max(300).optional().default(""),
});

const BASE_LEVEL: Record<string, number> = { beginner: 10, intermediate: 35, advanced: 60 };

export async function completeOnboardingAction(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const parsed = onboardingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { fieldErrors, error: "A few fields need attention." };
  }

  const data = parsed.data;
  const interests = data.interests
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);

  const profile = await prisma.studentProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id },
    update: {},
  });

  await prisma.studentProfile.update({
    where: { id: profile.id },
    data: {
      department: data.department,
      degree: data.degree,
      yearOfStudy: data.yearOfStudy,
      college: data.college ?? "",
      dreamJob: data.dreamJob,
      domain: data.domain,
      skillLevel: data.skillLevel,
      studyHoursPerDay: data.studyHoursPerDay,
      preferredStudyTime: data.preferredStudyTime,
      location: data.location ?? "",
      workMode: data.workMode,
      interests: JSON.stringify(interests),
      onboarded: true,
    },
  });

  const track = detectTrack({
    department: data.department,
    degree: data.degree,
    domain: data.domain,
    dreamJob: data.dreamJob,
    interests,
  });

  // Skills start at a level consistent with the student's self-assessment.
  const baseLevel = BASE_LEVEL[data.skillLevel] ?? 10;
  await prisma.skill.deleteMany({ where: { profileId: profile.id, source: "onboarding" } });
  await prisma.skill.createMany({
    data: track.coreSkills.map((name) => ({
      profileId: profile.id,
      name,
      category: "technical",
      level: baseLevel,
      target: Math.min(95, baseLevel + 45),
      source: "onboarding",
    })),
  });

  await prisma.careerGoal.create({
    data: {
      profileId: profile.id,
      targetRole: data.dreamJob,
      description: `Target role set during onboarding. Track: ${track.label}.`,
    },
  });

  // Replace any previous active roadmap so the plan matches the new goal.
  await prisma.learningRoadmap.updateMany({
    where: { profileId: profile.id, status: "active" },
    data: { status: "archived" },
  });

  const stages = buildRoadmapForTrack(track.id, data.skillLevel);
  const startIndex = LEVEL_INDEX[data.skillLevel] ?? 0;

  await prisma.learningRoadmap.create({
    data: {
      profileId: profile.id,
      targetRole: data.dreamJob,
      summary: `${stages.length}-stage ${track.label} path, tuned for a ${data.skillLevel} starting point.`,
      stages: {
        create: stages.map((stage, stageIndex) => ({
          title: stage.title,
          description: stage.description,
          order: stageIndex,
          status: stageIndex === 0 ? "in_progress" : "pending",
          topics: {
            create: stage.topics.map((topic, topicIndex) => ({
              title: topic.title,
              resourceUrl: topic.resourceUrl,
              estHours: topic.estHours,
              order: topicIndex,
              status: "pending",
            })),
          },
        })),
      },
    },
  });

  // A default study rhythm the student can edit in Settings.
  const startTime =
    data.preferredStudyTime === "morning"
      ? "08:00"
      : data.preferredStudyTime === "afternoon"
        ? "14:00"
        : data.preferredStudyTime === "night"
          ? "21:00"
          : "18:00";
  const endHour = Math.min(23, Number(startTime.slice(0, 2)) + data.studyHoursPerDay);

  await prisma.studySchedule.deleteMany({ where: { profileId: profile.id } });
  await prisma.studySchedule.createMany({
    data: [1, 2, 3, 4, 5].map((weekday) => ({
      profileId: profile.id,
      weekday,
      startTime,
      endTime: `${String(endHour).padStart(2, "0")}:00`,
      label: `${data.preferredStudyTime} study block`,
      active: true,
    })),
  });

  const refreshed = await prisma.studentProfile.findUniqueOrThrow({ where: { id: profile.id } });
  await generateSchedule(refreshed, 7);
  await syncMilestones(profile.id);

  await prisma.notification.create({
    data: {
      userId: user.id,
      type: "planner",
      title: "Your first week is planned",
      body: `Seven days of ${track.label} work, sized to ${data.studyHoursPerDay}h a day. Open the planner to adjust anything.`,
      href: "/planner",
    },
  });

  redirect("/dashboard");
}
