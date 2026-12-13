"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getProfileOrThrow, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NOTIFICATION_KEYS, type NotificationPrefs } from "@/lib/notification-prefs";
import { generateSchedule } from "@/lib/planner";
import { syncMilestones } from "@/lib/milestones";

export type ProfileState = { error?: string; message?: string } | null;

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  department: z.string().trim().min(2, "Department is required").max(80),
  degree: z.string().trim().min(2, "Degree is required").max(80),
  yearOfStudy: z.coerce.number().int().min(1).max(5),
  college: z.string().trim().max(120).optional().default(""),
  dreamJob: z.string().trim().min(2, "A target role keeps everything relevant").max(80),
  domain: z.string().trim().min(2, "Choose a domain").max(80),
  skillLevel: z.enum(["beginner", "intermediate", "advanced"]),
  studyHoursPerDay: z.coerce.number().int().min(1, "At least one hour").max(10, "Ten hours is the maximum"),
  preferredStudyTime: z.enum(["morning", "afternoon", "evening", "night"]),
  location: z.string().trim().max(80).optional().default(""),
  workMode: z.enum(["remote", "onsite", "hybrid", "any"]),
  bio: z.string().trim().max(400).optional().default(""),
  interests: z.string().trim().max(300).optional().default(""),
});

export async function updateProfileAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const { user, profile } = await getProfileOrThrow();
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  const data = parsed.data;
  const interests = data.interests
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 8);

  await prisma.user.update({ where: { id: user.id }, data: { name: data.name } });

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
      bio: data.bio ?? "",
      interests: JSON.stringify(interests),
    },
  });

  await syncMilestones(profile.id);
  revalidatePath("/profile");
  revalidatePath("/dashboard");
  revalidatePath("/settings");
  return { message: "Profile updated. New recommendations will use these details." };
}

const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    next: z
      .string()
      .min(8, "Use at least 8 characters")
      .regex(/[A-Za-z]/, "Include at least one letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirm: z.string(),
  })
  .refine((data) => data.next === data.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });

export async function changePasswordAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const { user } = await getProfileOrThrow();
  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the password fields." };
  }

  const record = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  const valid = await verifyPassword(parsed.data.current, record.passwordHash);
  if (!valid) return { error: "Your current password is not correct." };

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(parsed.data.next) },
  });

  return { message: "Password changed." };
}

export async function updateNotificationPrefsAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const { profile } = await getProfileOrThrow();

  const prefs: NotificationPrefs = {
    ...Object.fromEntries(
      NOTIFICATION_KEYS.map((key) => [key, formData.get(key) === "on"]),
    ),
    frequency:
      formData.get("frequency") === "weekly"
        ? "weekly"
        : formData.get("frequency") === "off"
          ? "off"
          : "daily",
  } as NotificationPrefs;

  await prisma.studentProfile.update({
    where: { id: profile.id },
    data: { notificationPrefs: JSON.stringify(prefs) },
  });

  revalidatePath("/settings");
  revalidatePath("/notifications");
  return { message: "Notification preferences saved." };
}

/** Rebuilds the week from the current profile and roadmap. */
export async function replanWeekAction(): Promise<void> {
  const { profile } = await getProfileOrThrow();
  const created = await generateSchedule(profile, 7);
  revalidatePath("/planner");
  revalidatePath("/settings");
  if (created > 0) {
    await prisma.notification.create({
      data: {
        userId: profile.userId,
        type: "planner",
        title: "Week rebuilt",
        body: `${created} blocks scheduled with your latest study hours and roadmap.`,
        href: "/planner",
      },
    });
  }
}
