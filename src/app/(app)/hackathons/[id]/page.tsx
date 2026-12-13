import Link from "next/link";
import { notFound } from "next/navigation";

import {
  markHackathonSubmittedAction,
  saveHackathonProjectAction,
  setHackathonStatusAction,
} from "@/app/actions/opportunities";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Card, EmptyState, PageHeading, Progress, SectionHeading } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { daysUntil, formatDate, parseList } from "@/lib/utils";

export const metadata = { title: "Hackathon Workspace" };

export default async function HackathonWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { profile } = await requireProfile();
  const { id } = await params;

  // Scoped by profileId, so another student's id simply 404s.
  const match = await prisma.hackathonMatch.findFirst({
    where: { profileId: profile.id, hackathonId: id },
    include: { hackathon: true },
  });

  if (!match) notFound();

  const [project, submission, tasks] = await Promise.all([
    prisma.project.findFirst({ where: { profileId: profile.id, hackathonId: id } }),
    prisma.application.findFirst({ where: { profileId: profile.id, kind: "hackathon", refId: id } }),
    prisma.plannerTask.findMany({
      where: { profileId: profile.id, category: "hackathon", status: "pending" },
      orderBy: { date: "asc" },
      take: 3,
    }),
  ]);

  const hackathon = match.hackathon;
  const preparation = parseList(match.preparation);
  const ideas = parseList(match.projectIdeas);
  const skills = parseList(match.skills);
  const themes = parseList(hackathon.themes);
  const deadline = hackathon.submissionDeadline ?? hackathon.registrationDeadline;
  const daysLeft = daysUntil(deadline);

  const phases =
    daysLeft !== null && daysLeft >= 0
      ? [
          { title: "Validate the idea", detail: "One sentence problem, one sentence demo. Cut anything that does not serve the demo.", when: "First 20% of the time" },
          { title: "Build the demo path", detail: "The shortest route from input to visible result. Skip authentication polish and edge cases.", when: "Next 50% of the time" },
          { title: "Make it presentable", detail: "Clean the one screen judges see, write the README, record the demo video.", when: "Next 20% of the time" },
          { title: "Submit early", detail: "Submit a working version, then keep improving. A late perfect project scores zero.", when: "Last 10% of the time" },
        ]
      : [];

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow={`${hackathon.sourceName} · ${hackathon.mode}`}
        title={hackathon.title}
        description={`${hackathon.organization || "Organiser not published"} · ${themes.length ? themes.join(", ") : "themes not published"}`}
        action={
          <div className="flex flex-wrap gap-2">
            <a
              href={hackathon.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="btn-secondary"
            >
              Official page ↗
            </a>
            <Link href="/mentor?mode=hackathon" className="btn-primary">
              Plan with mentor
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Deadline</p>
          <p className="mt-1 text-lg font-semibold text-ink-900">
            {deadline ? formatDate(deadline) : "Not published"}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            {daysLeft === null ? "Check the official page" : daysLeft < 0 ? "Already closed" : `${daysLeft} days left`}
          </p>
        </div>
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Match</p>
          <p className="mt-1 text-lg font-semibold text-ink-900">{match.score}%</p>
          <p className="mt-1 text-xs text-ink-500">from your department, skills and level</p>
        </div>
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Submission</p>
          <p className="mt-1 text-lg font-semibold text-ink-900">
            {submission ? "Recorded" : "Not yet"}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            {submission ? "Marked by you" : "You submit on the official page"}
          </p>
        </div>
      </div>

      {daysLeft !== null && daysLeft >= 0 ? (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink-900">Time budget</p>
            <Badge tone="warm">{daysLeft} days remaining</Badge>
          </div>
          <div className="mt-3">
            <Progress
              value={Math.max(0, Math.min(100, 100 - (daysLeft / 30) * 100))}
              label="Share of a 30-day preparation window used"
              tone="warm"
            />
          </div>
          <ol className="mt-4 space-y-2">
            {phases.map((phase, index) => (
              <li key={phase.title} className="flex gap-3 rounded-xl border border-ink-100 p-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink-900">{phase.title}</p>
                  <p className="text-sm text-ink-600">{phase.detail}</p>
                  <p className="mt-0.5 text-xs text-ink-500">{phase.when}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <SectionHeading
            title="Your project"
            description="One project per hackathon. Keep it honest — the status is what you would tell a judge."
          />

          <Card>
            <form action={saveHackathonProjectAction} className="space-y-3">
              <input type="hidden" name="hackathonId" value={hackathon.id} />

              <div>
                <label className="label" htmlFor="project-title">
                  Project name
                </label>
                <input
                  id="project-title"
                  name="title"
                  className="input"
                  defaultValue={project?.title ?? ""}
                  placeholder="One line: what you are building"
                  required
                />
              </div>

              <div>
                <label className="label" htmlFor="project-description">
                  Problem and demo
                </label>
                <textarea
                  id="project-description"
                  name="description"
                  rows={3}
                  className="input resize-none"
                  defaultValue={project?.description ?? ""}
                  placeholder="Who has the problem, what you will show in the demo."
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="project-repo">
                    Repository URL
                  </label>
                  <input
                    id="project-repo"
                    name="repoUrl"
                    type="url"
                    className="input"
                    defaultValue={project?.repoUrl ?? ""}
                    placeholder="https://github.com/you/project"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="project-status">
                    Status
                  </label>
                  <select
                    id="project-status"
                    name="status"
                    className="input"
                    defaultValue={project?.status ?? "idea"}
                  >
                    <option value="idea">Idea</option>
                    <option value="building">Building</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              <SubmitButton pendingLabel="Saving…">{project ? "Update project" : "Save project"}</SubmitButton>
            </form>
          </Card>

          <SectionHeading title="Preparation checklist" description="From your matched skills and the shape of this hackathon." />
          <Card>
            <ul className="space-y-2 text-sm text-ink-700">
              {preparation.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-brand-500">□</span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="divider" />
            <p className="text-sm font-semibold text-ink-900">Suggested project directions</p>
            <ul className="mt-1.5 space-y-1 text-sm text-ink-700">
              {ideas.map((idea) => (
                <li key={idea}>· {idea}</li>
              ))}
            </ul>
            {skills.length > 0 ? (
              <>
                <div className="divider" />
                <p className="text-sm font-semibold text-ink-900">Skills to lean on</p>
                <p className="mt-1 text-sm text-ink-700">{skills.join(", ")}</p>
              </>
            ) : null}
          </Card>

          <Card>
            <h2 className="section-title">Submission</h2>
            <p className="muted mt-1">
              ACADEMIA never submits anything for you. Submit on the official page, then record it here
              so it counts toward your milestones and portfolio.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={hackathon.sourceUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="btn-secondary"
              >
                Open submission page ↗
              </a>
              {submission ? (
                <span className="badge badge-mint">Recorded as submitted</span>
              ) : (
                <form action={markHackathonSubmittedAction}>
                  <input type="hidden" name="hackathonId" value={hackathon.id} />
                  <SubmitButton pendingLabel="Recording…">I have submitted</SubmitButton>
                </form>
              )}
            </div>
          </Card>
        </section>

        <aside className="space-y-4">
          <Card>
            <h2 className="section-title">Preparation tasks</h2>
            {tasks.length === 0 ? (
              <p className="muted mt-2">
                No hackathon tasks in your planner yet. Joining added the deadline — regenerate your
                week to get preparation blocks.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {tasks.map((task) => (
                  <li key={task.id} className="rounded-xl border border-ink-100 p-2.5">
                    <p className="text-sm font-medium text-ink-800">{task.title}</p>
                    <p className="text-xs text-ink-500">{formatDate(task.date)} · {task.durationMin} min</p>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/planner" className="link mt-3 inline-block text-sm">
              Open planner
            </Link>
          </Card>

          <Card>
            <h2 className="section-title">Source details</h2>
            <dl className="mt-2 space-y-2 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">Source</dt>
                <dd className="text-ink-800">{hackathon.sourceName}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">Fetched</dt>
                <dd className="text-ink-800">{formatDate(hackathon.fetchedAt)}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">Eligibility</dt>
                <dd className="text-ink-800">
                  {hackathon.eligibility || "Not published in the source feed — check the official page"}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <h2 className="section-title">Change of plan?</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              <form action={setHackathonStatusAction}>
                <input type="hidden" name="matchId" value={match.id} />
                <input type="hidden" name="status" value="saved" />
                <SubmitButton variant="secondary" pendingLabel="Saving…">
                  Move to saved
                </SubmitButton>
              </form>
              <form action={setHackathonStatusAction}>
                <input type="hidden" name="matchId" value={match.id} />
                <input type="hidden" name="status" value="dismissed" />
                <SubmitButton variant="ghost" pendingLabel="Removing…">
                  Withdraw
                </SubmitButton>
              </form>
            </div>
          </Card>
        </aside>
      </div>

      {!project ? (
        <EmptyState
          title="No project saved yet"
          description="Even a one-line problem statement helps: it turns the hackathon from a date into a plan."
          icon="◇"
        />
      ) : null}
    </div>
  );
}
