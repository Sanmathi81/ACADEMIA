import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/db";

const COOKIE_NAME = "academia_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function secretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET is missing or too short. Copy .env.example to .env and set a long random value.",
    );
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 11);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string): Promise<void> {
  const token = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secretKey());

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  profileId: string | null;
  onboarded: boolean;
};

/**
 * Reads the session cookie and resolves the signed-in student.
 * Returns null when there is no valid session.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secretKey());
    const userId = payload.sub;
    if (!userId) return null;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: { select: { id: true, onboarded: true } } },
    });
    if (!user) return null;

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      profileId: user.profile?.id ?? null,
      onboarded: user.profile?.onboarded ?? false,
    };
  } catch {
    return null;
  }
}

/** Server components: redirect unauthenticated visitors to /login. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Server components: require a signed-in student that finished onboarding.
 * Everything student-specific is derived from this profile id, never from
 * client input, which is what stops one student reading another's records.
 */
export async function requireProfile() {
  const user = await requireUser();
  if (!user.profileId) redirect("/onboarding");
  if (!user.onboarded) redirect("/onboarding");

  const profile = await prisma.studentProfile.findUnique({
    where: { id: user.profileId },
    include: { user: true },
  });
  if (!profile) redirect("/onboarding");

  return { user, profile };
}

/** For server actions and route handlers: never redirects, throws instead. */
export async function getProfileOrThrow() {
  const user = await getSessionUser();
  if (!user?.profileId) throw new Error("UNAUTHENTICATED");
  const profile = await prisma.studentProfile.findUnique({ where: { id: user.profileId } });
  if (!profile) throw new Error("UNAUTHENTICATED");
  return { user, profile };
}
