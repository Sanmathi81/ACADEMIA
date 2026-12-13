"use client";

import Link from "next/link";
import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";

import { completeTaskAction, updateTaskAction } from "@/app/actions/planner";
import { saveHackathonAction, setInternshipStatusAction } from "@/app/actions/opportunities";
import { SubmitButton } from "@/components/submit-button";

type FocusTask = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  date: string;
  durationMin: number;
};

type Hackathon = {
  matchId: string;
  id: string;
  title: string;
  organization: string;
  sourceUrl: string;
  deadline: string | null;
  eligibility: string;
  themes: string[];
  status: string;
  verified: boolean;
};

type Internship = {
  matchId: string;
  role: string;
  company: string;
  sourceUrl: string;
  deadline: string | null;
  eligibility: string;
  duration: string;
  skills: string[];
  status: string;
  verified: boolean;
};

type DashboardProps = {
  name: string;
  department: string;
  goal: string;
  greeting: string;
  todayLabel: string;
  tomorrowKey: string;
  tasks: FocusTask[];
  todayComplete: number;
  todayTotal: number;
  learnProgress: number;
  learnDetail: string;
  practiceProgress: number;
  practiceDetail: string;
  growProgress: number;
  growDetail: string;
  currentStage: "learn" | "practice" | "grow";
  nextSuggestion: string;
  suggestionHref: string;
  hackathon: Hackathon | null;
  internship: Internship | null;
  currentMilestone: { title: string; description: string; current: number; target: number } | null;
  completedMilestones: { title: string; completedAt: string | null }[];
  milestoneCount: number;
  milestoneTotal: number;
  trackedSkills: number;
  aiConfigured: boolean;
  unread: number;
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(value));

function ProgressBar({ value }: { value: number }) {
  const progress = Math.max(0, Math.min(100, value));
  return (
    <div
      className="calm-progress mt-2 h-1.5 overflow-hidden rounded-full bg-brand-100"
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="calm-progress-fill h-full rounded-full bg-brand-600"
        style={{ "--progress-value": `${progress}%` } as CSSProperties}
      />
    </div>
  );
}

function StageLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className="link inline-flex min-h-10 items-center text-sm">
      {children}
    </Link>
  );
}

function HackathonCard({ item }: { item: Hackathon | null }) {
  if (!item) {
    return (
      <div className="rounded-2xl border border-dashed border-ink-200 p-4">
        <p className="text-sm font-medium text-ink-800">No matched hackathons to show right now.</p>
        <Link href="/hackathons" className="link mt-2 inline-flex min-h-10 items-center text-sm">
          Explore verified discovery
        </Link>
      </div>
    );
  }

  return (
    <article className="rounded-2xl border border-ink-100 bg-white p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-raised">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/hackathons/${item.id}`} className="font-semibold text-ink-900 hover:text-brand-800">
            {item.title}
          </Link>
          <p className="mt-1 text-sm text-ink-600">{item.organization || "Organizer not listed"}</p>
        </div>
        <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-800">
          Hackathon
        </span>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-500">
        {item.deadline ? `Registration by ${formatDate(item.deadline)}` : "Registration deadline not published"}
        {item.themes.length ? ` · ${item.themes.slice(0, 2).join(", ")}` : ""}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        {item.verified ? (
          <a href={item.sourceUrl} target="_blank" rel="noreferrer noopener" className="link min-h-10 inline-flex items-center text-sm">
            Official page ↗
          </a>
        ) : null}
        <Link href={`/hackathons/${item.id}`} className="link min-h-10 inline-flex items-center text-sm">
          Details
        </Link>
        {item.status !== "saved" ? (
          <form action={saveHackathonAction}>
            <input type="hidden" name="matchId" value={item.matchId} />
            <SubmitButton variant="ghost" pendingLabel="Saving…" className="min-h-10 px-2 text-sm">
              Save for later
            </SubmitButton>
          </form>
        ) : <span className="text-xs text-ink-500">Saved for later</span>}
      </div>
      {item.eligibility ? <p className="mt-2 text-xs text-ink-500">Eligibility: {item.eligibility}</p> : null}
    </article>
  );
}

function InternshipCard({ item }: { item: Internship | null }) {
  if (!item) {
    return (
      <div className="rounded-2xl border border-dashed border-ink-200 p-4">
        <p className="text-sm font-medium text-ink-800">No matched internships to show right now.</p>
        <Link href="/internships" className="link mt-2 inline-flex min-h-10 items-center text-sm">
          Explore verified discovery
        </Link>
      </div>
    );
  }

  return (
    <article className="rounded-2xl border border-ink-100 bg-white p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-raised">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-ink-900">{item.role}</p>
          <p className="mt-1 text-sm text-ink-600">{item.company}</p>
        </div>
        <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-800">
          Internship
        </span>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-500">
        {item.deadline ? `Apply by ${formatDate(item.deadline)}` : "Application deadline not published"}
        {item.duration ? ` · ${item.duration}` : ""}
      </p>
      {item.skills.length ? <p className="mt-1 text-xs text-ink-500">Skills: {item.skills.slice(0, 3).join(", ")}</p> : null}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        {item.verified ? (
          <a href={item.sourceUrl} target="_blank" rel="noreferrer noopener" className="link inline-flex min-h-10 items-center text-sm">
            Official posting ↗
          </a>
        ) : null}
        <Link href="/internships" className="link inline-flex min-h-10 items-center text-sm">
          Details
        </Link>
        {item.status !== "saved" && item.status !== "applied" ? (
          <form action={setInternshipStatusAction}>
            <input type="hidden" name="matchId" value={item.matchId} />
            <input type="hidden" name="status" value="saved" />
            <SubmitButton variant="ghost" pendingLabel="Saving…" className="min-h-10 px-2 text-sm">
              Save for later
            </SubmitButton>
          </form>
        ) : <span className="text-xs text-ink-500">{item.status === "applied" ? "Application tracked" : "Saved for later"}</span>}
      </div>
      {item.eligibility ? <p className="mt-2 text-xs text-ink-500">Eligibility: {item.eligibility}</p> : null}
    </article>
  );
}

export function DashboardClient(props: DashboardProps) {
  const [notice, setNotice] = useState<string | null>(null);

  async function saveTask(formData: FormData) {
    await updateTaskAction(formData);
    setNotice("Your plan is updated. Take one step at a time.");
  }

  async function postponeTask(formData: FormData) {
    await updateTaskAction(formData);
    setNotice("Moved to tomorrow. Your plan can flex.");
  }

  const stages = [
    {
      id: "learn",
      title: "Learn",
      subtitle: "Build skills at a steady pace",
      detail: props.learnDetail,
      progress: props.learnProgress,
      href: "/roadmap",
      action: "Open learning roadmap",
      extraHref: "/skills",
      extraAction: "Your skills",
    },
    {
      id: "practice",
      title: "Practice",
      subtitle: "Try a small challenge",
      detail: props.practiceDetail,
      progress: props.practiceProgress,
      href: "/arena",
      action: "Explore challenges",
      extraHref: "/quiz",
      extraAction: "Practice a topic",
    },
    {
      id: "grow",
      title: "Grow",
      subtitle: "Move toward your career goal",
      detail: props.growDetail,
      progress: props.growProgress,
      href: "/readiness",
      action: "Explore career readiness",
      extraHref: "/milestones",
      extraAction: "View milestones",
    },
  ] as const;

  return (
    <div className="calm-dashboard space-y-7 pb-5">
      <section className="welcome-panel relative isolate overflow-hidden rounded-[1.75rem] border border-brand-100 bg-white px-5 py-7 shadow-card sm:px-8 sm:py-9">
        <span className="welcome-orb welcome-orb-one" aria-hidden="true" />
        <span className="welcome-orb welcome-orb-two" aria-hidden="true" />
        <div className="relative max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-brand-800">
            {props.greeting} · {props.todayLabel}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink-900 sm:text-4xl">
            Welcome, {props.name}.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-ink-700 sm:text-lg">
            Your journey, at your own pace.
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink-600">
            {props.goal
              ? `Keep moving toward ${props.goal}, one small step at a time.`
              : "Every small step counts. Choose what feels right for today."}
            {props.department ? <span className="text-ink-500"> · {props.department}</span> : null}
          </p>
        </div>
        {props.unread > 0 ? (
          <Link
            href="/notifications"
            className="relative mt-5 inline-flex min-h-10 items-center rounded-full border border-brand-100 bg-white/80 px-3 text-xs font-medium text-ink-600 hover:bg-brand-50"
          >
            {props.unread} new note{props.unread === 1 ? "" : "s"}
          </Link>
        ) : null}
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(20rem,0.95fr)]">
        <section id="today-focus" className="scroll-mt-6 rounded-3xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-800">A gentle plan for today</p>
              <h2 className="section-title mt-1">Today&apos;s focus</h2>
            </div>
            <Link href="/planner" className="btn-secondary min-h-10 px-3 text-sm">Open planner</Link>
          </div>
          <p className="muted mt-2">A few suggested activities. Plans can always change.</p>

          {notice ? (
            <p className="calm-notice mt-3 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-800" role="status">
              {notice}
            </p>
          ) : null}

          {props.tasks.length === 0 ? (
            <div className="mt-4 rounded-2xl bg-ink-50 p-4">
              <p className="text-sm font-medium text-ink-800">You have space today.</p>
              <p className="mt-1 text-sm text-ink-600">Rest is part of progress. Add something to your planner whenever it helps.</p>
              <Link href="/planner" className="link mt-2 inline-flex min-h-10 items-center text-sm">Choose an activity</Link>
            </div>
          ) : (
            <>
              <ul className="mt-4 space-y-2.5">
                {props.tasks.slice(0, 3).map((task) => (
                  <li key={task.id} className="rounded-2xl border border-ink-100 px-3.5 py-3 transition hover:border-brand-200">
                    <div className="flex items-start gap-3">
                      <form action={completeTaskAction} className="pt-0.5">
                        <input type="hidden" name="taskId" value={task.id} />
                        <SubmitButton
                          variant={task.status === "completed" ? "secondary" : "ghost"}
                          pendingLabel="…"
                          className={`h-10 min-w-10 rounded-full px-0 ${task.status === "completed" ? "text-mint-700" : ""}`}
                          ariaLabel={task.status === "completed" ? `Mark ${task.title} as not done` : `Mark ${task.title} complete`}
                        >
                          {task.status === "completed" ? "✓" : "○"}
                        </SubmitButton>
                      </form>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-medium ${task.status === "completed" ? "text-ink-500 line-through" : "text-ink-900"}`}>
                          {task.title}
                        </p>
                        <p className="mt-1 text-xs text-ink-500">
                          {task.durationMin} min · {task.category}
                        </p>
                        {task.description ? (
                          <details className="task-details mt-1">
                            <summary className="min-h-9 cursor-pointer py-1 text-xs font-medium text-brand-800">A little more</summary>
                            <p className="pb-2 text-sm text-ink-600">{task.description}</p>
                          </details>
                        ) : null}
                        <details className="task-details mt-1">
                          <summary className="min-h-9 cursor-pointer py-1 text-xs font-medium text-ink-500">Adjust this activity</summary>
                          <form action={saveTask} className="mt-2 grid gap-2 rounded-xl bg-ink-50 p-3 sm:grid-cols-2">
                            <input type="hidden" name="taskId" value={task.id} />
                            <label className="text-xs font-medium text-ink-700 sm:col-span-2">
                              Activity
                              <input className="input mt-1 min-h-10" name="title" defaultValue={task.title} minLength={3} maxLength={120} required />
                            </label>
                            <label className="text-xs font-medium text-ink-700 sm:col-span-2">
                              Notes
                              <textarea className="input mt-1" name="description" rows={2} maxLength={500} defaultValue={task.description} />
                            </label>
                            <label className="text-xs font-medium text-ink-700">
                              Category
                              <select className="input mt-1 min-h-10" name="category" defaultValue={task.category}>
                                <option value="learning">Learning</option><option value="revision">Revision</option>
                                <option value="project">Project</option><option value="hackathon">Hackathon</option>
                                <option value="internship">Internship</option><option value="exam">Assessment</option>
                                <option value="break">Break</option><option value="personal">Personal</option>
                              </select>
                            </label>
                            <label className="text-xs font-medium text-ink-700">
                              Time to set aside
                              <input className="input mt-1 min-h-10" type="number" name="durationMin" min={10} max={240} step={5} defaultValue={task.durationMin} required />
                            </label>
                            <label className="text-xs font-medium text-ink-700">
                              Priority
                              <select className="input mt-1 min-h-10" name="priority" defaultValue={task.priority}>
                                <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                              </select>
                            </label>
                            <label className="text-xs font-medium text-ink-700">
                              Date
                              <input className="input mt-1 min-h-10" type="date" name="date" defaultValue={task.date} required />
                            </label>
                            <div className="sm:col-span-2">
                              <SubmitButton variant="secondary" pendingLabel="Saving…" className="min-h-10">Save changes</SubmitButton>
                            </div>
                          </form>
                        </details>
                      </div>
                      {task.status !== "completed" ? (
                        <form action={postponeTask} className="shrink-0">
                          <input type="hidden" name="taskId" value={task.id} />
                          <input type="hidden" name="date" value={props.tomorrowKey} />
                          <input type="hidden" name="priority" value={task.priority} />
                          <SubmitButton variant="ghost" pendingLabel="Moving…" className="min-h-10 px-2 text-xs">
                            Later
                          </SubmitButton>
                        </form>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-ink-500">
                {props.todayComplete} of {props.todayTotal} planned {props.todayTotal === 1 ? "activity" : "activities"} complete. You&apos;re making progress.
              </p>
            </>
          )}
        </section>

        <section className="ai-mentor-panel relative overflow-hidden rounded-3xl border border-brand-100 bg-brand-50 p-5 shadow-card sm:p-6">
          <div className="flex items-start gap-3">
            <span className="ai-breathing mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-xl text-brand-700" aria-hidden="true">
              ✦
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-800">Here when you need a hand</p>
              <h2 className="section-title mt-1">AI Mentor</h2>
              <p className="muted mt-1">Ask a question, explore an idea, or talk through your next step. No pressure to have it figured out.</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={`/mentor?mode=mentor&prompt=${encodeURIComponent("I am not sure what to focus on next. Can you help me choose one manageable step from my current roadmap?")}`}
              className="btn-primary min-h-11"
            >
              Ask the mentor
            </Link>
            <Link
              href={`/mentor?mode=project&prompt=${encodeURIComponent("I would like to explore a small project that fits my current skills. Help me think through a gentle starting point.")}`}
              className="btn-secondary min-h-11"
            >
              Explore an idea
            </Link>
          </div>
          <p className="mt-3 flex items-center gap-2 text-xs text-ink-500">
            <span className={`ai-status-dot ${props.aiConfigured ? "ai-status-ready" : ""}`} aria-hidden="true" />
            {props.aiConfigured ? "Your mentor is ready when you are." : "Guidance is available in scripted mode."}
          </p>
        </section>
      </div>

      <section id="growth-journey" className="scroll-mt-6 rounded-3xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-800">A path that grows with you</p>
            <h2 className="section-title mt-1">My Growth Journey</h2>
            <p className="muted mt-1">Learn, practice, and grow — explore each part whenever you&apos;re ready.</p>
          </div>
          <Link href={props.suggestionHref} className="link inline-flex min-h-10 items-center text-sm">
            {props.nextSuggestion}
          </Link>
        </div>
        <div className="journey-stages mt-5 grid gap-3 md:grid-cols-3">
          {stages.map((stage, index) => {
            const active = props.currentStage === stage.id;
            return (
              <article
                key={stage.id}
                className={`journey-stage rounded-2xl border p-4 ${active ? "border-brand-300 bg-brand-50/70" : "border-ink-100 bg-white"}`}
                style={{ animationDelay: `${index * 70}ms` }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-800">0{index + 1}</span>
                  {active ? <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-brand-800">You&apos;re here</span> : null}
                </div>
                <h3 className="mt-3 text-lg font-semibold text-ink-900">{stage.title}</h3>
                <p className="mt-0.5 text-sm text-ink-600">{stage.subtitle}</p>
                <p className="mt-3 text-xs leading-relaxed text-ink-500">{stage.detail}</p>
                <ProgressBar value={stage.progress} />
                <div className="mt-2 flex items-center justify-between text-xs text-ink-500">
                  <span>Progress</span><span>{stage.progress}%</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4">
                  <StageLink href={stage.href}>{stage.action}</StageLink>
                  <StageLink href={stage.extraHref}>{stage.extraAction}</StageLink>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section id="opportunities" className="scroll-mt-6">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-800">Only verified matches</p>
            <h2 className="section-title mt-1">Opportunities to explore</h2>
          </div>
          <Link href="/hackathons" className="link inline-flex min-h-10 items-center text-sm">All opportunities</Link>
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <HackathonCard item={props.hackathon} />
          <InternshipCard item={props.internship} />
        </div>
      </section>

      <section className="rounded-3xl border border-ink-200 bg-white p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-800">A quiet look back</p>
            <h2 className="section-title mt-1">My Progress</h2>
          </div>
          <Link href="/milestones" className="link inline-flex min-h-10 items-center text-sm">See your milestones</Link>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-ink-50 p-4">
            <p className="text-sm font-medium text-ink-800">Today&apos;s plan</p>
            <p className="mt-1 text-xs text-ink-500">{props.todayComplete} of {props.todayTotal} activities complete</p>
            <ProgressBar value={props.todayTotal ? (props.todayComplete / props.todayTotal) * 100 : 0} />
          </div>
          <div className="rounded-2xl bg-ink-50 p-4">
            <p className="text-sm font-medium text-ink-800">Learning journey</p>
            <p className="mt-1 text-xs text-ink-500">{props.learnDetail}</p>
            <ProgressBar value={props.learnProgress} />
          </div>
          <div className="rounded-2xl bg-ink-50 p-4">
            <p className="text-sm font-medium text-ink-800">Milestones reached</p>
            <p className="mt-1 text-xs text-ink-500">{props.milestoneCount} of {props.milestoneTotal} · {props.trackedSkills} skills tracked</p>
            <ProgressBar value={props.milestoneTotal ? (props.milestoneCount / props.milestoneTotal) * 100 : 0} />
          </div>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {props.currentMilestone ? (
            <div className="rounded-2xl border border-brand-100 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-800">A next milestone</p>
              <p className="mt-1 text-sm font-semibold text-ink-900">{props.currentMilestone.title}</p>
              <p className="mt-1 text-xs text-ink-600">{props.currentMilestone.description}</p>
              <p className="mt-2 text-xs text-ink-500">{props.currentMilestone.current} of {props.currentMilestone.target} steps</p>
            </div>
          ) : null}
          {props.completedMilestones.length ? (
            <div className="rounded-2xl border border-mint-200/70 bg-mint-100/40 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-600">Small steps already taken</p>
              <ul className="mt-2 space-y-1.5">
                {props.completedMilestones.slice(0, 2).map((item) => (
                  <li key={item.title} className="flex items-start gap-2 text-sm text-ink-700">
                    <span className="milestone-check text-mint-600" aria-hidden="true">✓</span>
                    <span>{item.title}{item.completedAt ? <span className="ml-1 text-xs text-ink-500">· {formatDate(item.completedAt)}</span> : null}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
        {props.completedMilestones.length === 0 && !props.currentMilestone ? (
          <p className="mt-4 rounded-2xl bg-ink-50 p-4 text-sm text-ink-600">Your learning journey is just beginning. Ready when you are.</p>
        ) : null}
      </section>
    </div>
  );
}
