"use server";

import { revalidatePath } from "next/cache";

import { getProfileOrThrow } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const { user } = await getProfileOrThrow();
  const id = String(formData.get("notificationId") ?? "");
  if (!id) return;

  await prisma.notification.updateMany({
    where: { id, userId: user.id },
    data: { readAt: new Date() },
  });

  revalidatePath("/notifications");
}

export async function markAllNotificationsReadAction(): Promise<void> {
  const { user } = await getProfileOrThrow();

  await prisma.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });

  revalidatePath("/notifications");
  revalidatePath("/dashboard");
}

export async function deleteNotificationAction(formData: FormData): Promise<void> {
  const { user } = await getProfileOrThrow();
  const id = String(formData.get("notificationId") ?? "");
  if (!id) return;

  await prisma.notification.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/notifications");
}
