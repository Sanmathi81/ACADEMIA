"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { createSession, destroySession, getSessionUser, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";

export type AuthState = { error?: string; fieldErrors?: Record<string, string> } | null;

const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name").max(80, "That name is too long"),
    email: emailSchema,
    password: z
      .string()
      .min(8, "Use at least 8 characters")
      .max(72, "Use 72 characters or fewer")
      .regex(/[A-Za-z]/, "Include at least one letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirm: z.string(),
  })
  .refine((data) => data.password === data.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { fieldErrors, error: "Please fix the highlighted fields." };
  }

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    return { error: "An account with that email already exists. Try signing in instead." };
  }

  const user = await prisma.user.create({
    data: {
      email: parsed.data.email,
      name: parsed.data.name,
      passwordHash: await hashPassword(parsed.data.password),
      profile: { create: {} },
    },
    include: { profile: true },
  });

  await prisma.notification.create({
    data: {
      userId: user.id,
      type: "career",
      title: `Welcome, ${parsed.data.name.split(" ")[0]}`,
      body: "Finish onboarding and ACADEMIA will build your roadmap, planner and opportunity matches around your goal.",
      href: "/onboarding",
    },
  });

  await createSession(user.id);
  redirect("/onboarding");
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = emailSchema.safeParse(formData.get("email"));
  const password = String(formData.get("password") ?? "");

  if (!email.success || password.length === 0) {
    return { error: "Enter your email and password." };
  }

  const user = await prisma.user.findUnique({
    where: { email: email.data },
    include: { profile: { select: { onboarded: true } } },
  });

  // Same message for both cases so the form cannot be used to enumerate accounts.
  const invalid = { error: "That email and password combination does not match an account." };
  if (!user) return invalid;

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return invalid;

  await createSession(user.id);
  redirect(user.profile?.onboarded ? "/dashboard" : "/onboarding");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/login");
}

/** Small helper used by onboarding to confirm the caller is signed in. */
export async function currentUserId(): Promise<string | null> {
  const user = await getSessionUser();
  return user?.id ?? null;
}
