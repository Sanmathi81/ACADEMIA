import Link from "next/link";
import { redirect } from "next/navigation";

import { BrandMark } from "@/components/brand-mark";
import { getSessionUser } from "@/lib/auth";

export const metadata = {
  title: "ACADEMIA — from potential to proof",
  description:
    "ACADEMIA is a student growth companion: AI mentor, personalised roadmap, smart planner, real hackathon and internship discovery, and honest career readiness.",
};

const PILLARS = [
  {
    title: "Know where you stand",
    body: "A short onboarding turns your department, goals and study hours into a skill baseline and a roadmap that starts where you actually are.",
    icon: "◎",
  },
  {
    title: "Always know the next step",
    body: "The planner builds a week that fits your hours, with breaks built in. Miss a day and it quietly moves the work instead of guilt-tripping you.",
    icon: "◷",
  },
  {
    title: "Real opportunities only",
    body: "Hackathons and internships are fetched from official sources with links back to the original page. When a source is unreachable, we say so.",
    icon: "◇",
  },
  {
    title: "A mentor that remembers",
    body: "The AI mentor reads your profile, roadmap stage and weak topics before answering, and gives hints before solutions.",
    icon: "✦",
  },
];

const STEPS = [
  { title: "Tell us your goal", body: "Department, dream job, study hours, current level." },
  { title: "Get your plan", body: "A staged roadmap, skill baselines and the first week of tasks." },
  { title: "Work one block at a time", body: "Three focused blocks a day, with revision and breaks." },
  { title: "Apply with evidence", body: "Matched hackathons and internships, plus readiness gaps." },
];

export default async function LandingPage() {
  const user = await getSessionUser();
  if (user) redirect(user.onboarded ? "/dashboard" : "/onboarding");

  return (
    <div className="min-h-screen bg-ink-50">
      <header className="sticky top-0 z-30 border-b border-ink-200/70 bg-ink-50/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark className="h-9 w-9 rounded-xl" />
            <span className="text-sm font-bold tracking-tight text-ink-900">ACADEMIA</span>
          </Link>
          <nav className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost btn-sm">
              Sign in
            </Link>
            <Link href="/register" className="btn-primary btn-sm">
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto w-full max-w-6xl px-5 pb-14 pt-14 sm:pt-20">
          <div className="max-w-3xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <span aria-hidden>✦</span> A student growth companion, not another course list
            </p>
            <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight text-ink-900 sm:text-5xl">
              From discovering your potential to proving your skills.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-600 sm:text-lg">
              Most students do not lack information — they lack a sequence. ACADEMIA turns your goal
              into a roadmap, your roadmap into a weekly plan, and your work into evidence you can
              show at an interview.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/register" className="btn-primary">
                Create your free account
              </Link>
              <Link href="/login" className="btn-secondary">
                Try the demo account
              </Link>
            </div>
            <p className="mt-3 text-xs text-ink-500">
              Demo: demo@academia.app · Demo1234 — a pre-filled AI &amp; DS profile.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((pillar) => (
              <div key={pillar.title} className="card">
                <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  {pillar.icon}
                </span>
                <h2 className="text-sm font-semibold text-ink-900">{pillar.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{pillar.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-ink-200 bg-white">
          <div className="mx-auto w-full max-w-6xl px-5 py-14">
            <h2 className="text-2xl font-semibold tracking-tight text-ink-900">
              How a week with ACADEMIA looks
            </h2>
            <p className="muted mt-2 max-w-2xl">
              The whole loop is four steps, repeated. Nothing here requires you to already know what
              to learn.
            </p>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <li key={step.title} className="rounded-2xl border border-ink-200 p-5">
                  <span className="text-xs font-bold text-brand-600">0{index + 1}</span>
                  <h3 className="mt-1 text-sm font-semibold text-ink-900">{step.title}</h3>
                  <p className="mt-1.5 text-sm text-ink-600">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-14">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card">
              <h2 className="text-lg font-semibold tracking-tight text-ink-900">
                What ACADEMIA will not do
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm text-ink-600">
                <li className="flex gap-2">
                  <span className="text-brand-600">—</span> Invent hackathons, internships, deadlines
                  or links. Everything shown comes from a source, with the original URL.
                </li>
                <li className="flex gap-2">
                  <span className="text-brand-600">—</span> Promise you a job. The readiness score is a
                  preparation signal, not a hiring prediction.
                </li>
                <li className="flex gap-2">
                  <span className="text-brand-600">—</span> Guilt you for a missed day. Tasks move
                  forward; the plan adapts.
                </li>
                <li className="flex gap-2">
                  <span className="text-brand-600">—</span> Hand you a finished project. The mentor
                  gives hints and structure, and you do the building.
                </li>
              </ul>
            </div>

            <div className="card bg-ink-900 text-ink-50">
              <h2 className="text-lg font-semibold tracking-tight">Built to be checked</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-200">
                Your data is scoped to your account on the server for every query. API keys stay on
                the server. Opportunity sources are named on every card, and an unreachable source
                shows an honest unavailable state instead of placeholder listings.
              </p>
              <Link href="/register" className="btn-primary mt-5">
                Start with your goal
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-6 text-xs text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <p>ACADEMIA — every step, guided.</p>
          <p>Built with Next.js, Prisma and the Gemini API.</p>
        </div>
      </footer>
    </div>
  );
}
