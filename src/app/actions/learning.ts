"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getProfileOrThrow } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { detectTrack } from "@/lib/domain";
import { syncMilestones } from "@/lib/milestones";
import { buildRoadmapForTrack } from "@/lib/roadmaps";
import { parseList } from "@/lib/utils";

export type ActionState = { error?: string; message?: string } | null;

/** Flips a roadmap topic between pending and completed. Ownership is enforced. */
export async function toggleTopicAction(formData: FormData): Promise<void> {
  const { profile } = await getProfileOrThrow();
  const topicId = String(formData.get("topicId") ?? "");
  if (!topicId) return;

  const topic = await prisma.roadmapTopic.findFirst({
    where: { id: topicId, stage: { roadmap: { profileId: profile.id } } },
    include: { stage: { include: { topics: true, roadmap: true } } },
  });
  if (!topic) return;

  const completed = topic.status === "completed";
  await prisma.roadmapTopic.update({
    where: { id: topic.id },
    data: {
      status: completed ? "pending" : "completed",
      completedAt: completed ? null : new Date(),
    },
  });

  // The stage becomes in_progress on first completion and completed when all
  // its topics are done. The next stage then becomes the active one.
  const topics = topic.stage.topics.map((entry) =>
    entry.id === topic.id ? { ...entry, status: completed ? "pending" : "completed" } : entry,
  );
  const doneCount = topics.filter((entry) => entry.status === "completed").length;
  const stageStatus =
    doneCount === 0 ? "in_progress" : doneCount === topics.length ? "completed" : "in_progress";

  await prisma.roadmapStage.update({ where: { id: topic.stage.id }, data: { status: stageStatus } });

  if (stageStatus === "completed") {
    const next = await prisma.roadmapStage.findFirst({
      where: { roadmapId: topic.stage.roadmapId, order: { gt: topic.stage.order } },
      orderBy: { order: "asc" },
    });
    if (next && next.status === "pending") {
      await prisma.roadmapStage.update({ where: { id: next.id }, data: { status: "in_progress" } });
    }
  }

  // Completing a topic lifts the matching skill a little — steady, not dramatic.
  if (!completed) {
    const skills = await prisma.skill.findMany({ where: { profileId: profile.id } });
    const match = skills.find((skill) =>
      topic.title.toLowerCase().includes(skill.name.toLowerCase()),
    );
    if (match) {
      await prisma.skill.update({
        where: { id: match.id },
        data: { level: Math.min(100, match.level + 3) },
      });
    }
    await prisma.progressRecord.create({
      data: { profileId: profile.id, metric: "skill_points", value: 3, note: topic.title },
    });
  }

  await syncMilestones(profile.id);
  revalidatePath("/roadmap");
  revalidatePath("/dashboard");
  revalidatePath("/skills");
}

/** Regenerates the roadmap for the student's current target role. */
export async function regenerateRoadmapAction(): Promise<void> {
  const { profile } = await getProfileOrThrow();

  const track = detectTrack({
    department: profile.department,
    degree: profile.degree,
    domain: profile.domain,
    dreamJob: profile.dreamJob,
    interests: parseList(profile.interests),
  });

  const stages = buildRoadmapForTrack(track.id, profile.skillLevel);

  await prisma.learningRoadmap.updateMany({
    where: { profileId: profile.id, status: "active" },
    data: { status: "archived" },
  });

  await prisma.learningRoadmap.create({
    data: {
      profileId: profile.id,
      targetRole: profile.dreamJob || track.label,
      summary: `Regenerated ${stages.length}-stage ${track.label} path for a ${profile.skillLevel} starting point.`,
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

  await syncMilestones(profile.id);
  revalidatePath("/roadmap");
  revalidatePath("/dashboard");
}

const skillSchema = z.object({
  name: z.string().trim().min(2, "Skill name is too short").max(40, "Keep it under 40 characters"),
  category: z.enum(["technical", "aptitude", "soft"]),
  level: z.coerce.number().int().min(0).max(100),
  target: z.coerce.number().int().min(1).max(100),
});

export async function addSkillAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { profile } = await getProfileOrThrow();
  const parsed = skillSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the skill details." };
  }
  if (parsed.data.target < parsed.data.level) {
    return { error: "The target level should be at or above your current level." };
  }

  const existing = await prisma.skill.findFirst({
    where: { profileId: profile.id, name: parsed.data.name },
  });
  if (existing) {
    await prisma.skill.update({
      where: { id: existing.id },
      data: { level: parsed.data.level, target: parsed.data.target, category: parsed.data.category },
    });
    await syncMilestones(profile.id);
    revalidatePath("/skills");
    return { message: `${parsed.data.name} updated.` };
  }

  await prisma.skill.create({
    data: {
      profileId: profile.id,
      name: parsed.data.name,
      category: parsed.data.category,
      level: parsed.data.level,
      target: parsed.data.target,
      source: "manual",
    },
  });

  await syncMilestones(profile.id);
  revalidatePath("/skills");
  revalidatePath("/dashboard");
  return { message: `${parsed.data.name} added to your skill profile.` };
}

/** Adjusts a skill level by a small step, up or down. */
export async function adjustSkillAction(formData: FormData): Promise<void> {
  const { profile } = await getProfileOrThrow();
  const skillId = String(formData.get("skillId") ?? "");
  const delta = Number(formData.get("delta") ?? 0);
  if (!skillId || !Number.isFinite(delta)) return;

  const skill = await prisma.skill.findFirst({ where: { id: skillId, profileId: profile.id } });
  if (!skill) return;

  const level = Math.max(0, Math.min(100, skill.level + delta));
  await prisma.skill.update({ where: { id: skill.id }, data: { level } });
  await prisma.progressRecord.create({
    data: { profileId: profile.id, metric: "skill_points", value: delta, note: `${skill.name} → ${level}` },
  });

  await syncMilestones(profile.id);
  revalidatePath("/skills");
  revalidatePath("/readiness");
}

export async function deleteSkillAction(formData: FormData): Promise<void> {
  const { profile } = await getProfileOrThrow();
  const skillId = String(formData.get("skillId") ?? "");
  if (!skillId) return;

  await prisma.skill.deleteMany({ where: { id: skillId, profileId: profile.id } });
  await syncMilestones(profile.id);
  revalidatePath("/skills");
}

const projectSchema = z.object({
  title: z.string().trim().min(3, "Give the project a name").max(80),
  description: z.string().trim().max(500).optional().default(""),
  repoUrl: z.string().trim().url("Enter a full URL, e.g. https://github.com/you/project").or(z.literal("")).optional(),
  status: z.enum(["idea", "building", "completed"]),
});

export async function saveProjectAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { profile } = await getProfileOrThrow();
  const parsed = projectSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the project details." };
  }

  await prisma.project.create({
    data: {
      profileId: profile.id,
      title: parsed.data.title,
      description: parsed.data.description ?? "",
      repoUrl: parsed.data.repoUrl ?? "",
      status: parsed.data.status,
    },
  });

  await syncMilestones(profile.id);
  revalidatePath("/skills");
  revalidatePath("/milestones");
  revalidatePath("/readiness");
  return { message: "Project added." };
}

export async function updateProjectStatusAction(formData: FormData): Promise<void> {
  const { profile } = await getProfileOrThrow();
  const projectId = String(formData.get("projectId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!projectId || !["idea", "building", "completed"].includes(status)) return;

  await prisma.project.updateMany({
    where: { id: projectId, profileId: profile.id },
    data: { status },
  });

  await syncMilestones(profile.id);
  revalidatePath("/skills");
  revalidatePath("/milestones");
  revalidatePath("/readiness");
}
