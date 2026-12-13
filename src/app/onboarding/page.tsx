import Link from "next/link";
import { redirect } from "next/navigation";

import { OnboardingForm } from "@/app/onboarding/onboarding-form";
import { logoutAction } from "@/app/actions/auth";
import { BrandMark } from "@/components/brand-mark";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata = { title: "Set up your profile" };

export default async function OnboardingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const profile = user.profileId
    ? await prisma.studentProfile.findUnique({ where: { id: user.profileId } })
    : null;

  return (
    <div className="min-h-screen bg-ink-50">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark className="h-9 w-9 rounded-xl" />
          <span className="text-sm font-bold tracking-tight text-ink-900">ACADEMIA</span>
        </Link>
        <form action={logoutAction}>
          <button type="submit" className="btn-ghost btn-sm">
            Sign out
          </button>
        </form>
      </header>

      <main className="mx-auto w-full max-w-3xl px-5 pb-16">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">
            Step 1 of 1 · about 2 minutes
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink-900 sm:text-3xl">
            Let&apos;s understand where you are, {user.name.split(" ")[0]}
          </h1>
          <p className="muted mt-2 max-w-xl">
            Everything ACADEMIA builds — your roadmap, weekly plan, hackathon and internship
            matches — is derived from these answers. You can change any of it later in Settings.
          </p>
        </div>

        <OnboardingForm
          defaults={{
            department: profile?.department ?? "",
            degree: profile?.degree ?? "",
            yearOfStudy: profile?.yearOfStudy ?? 1,
            college: profile?.college ?? "",
            dreamJob: profile?.dreamJob ?? "",
            domain: profile?.domain ?? "",
            skillLevel: profile?.skillLevel ?? "beginner",
            studyHoursPerDay: profile?.studyHoursPerDay ?? 2,
            preferredStudyTime: profile?.preferredStudyTime ?? "evening",
            location: profile?.location ?? "",
            workMode: profile?.workMode ?? "any",
            interests: profile?.interests && profile.interests !== "[]" ? JSON.parse(profile.interests).join(", ") : "",
          }}
        />
      </main>
    </div>
  );
}
