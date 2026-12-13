import { Badge, Card, EmptyState, LinkButton, PageHeading, Progress } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { syncMilestones } from "@/lib/milestones";
import { addDays, formatDate, startOfDay } from "@/lib/utils";

export const metadata = { title: "Milestone Tracker" };

const CATEGORY_TONE: Record<string, "brand" | "mint" | "warm" | "neutral"> = {
  learning: "brand",
  project: "mint",
  quiz: "neutral",
  hackathon: "warm",
  internship: "brand",
  career: "mint",
};

export default async function MilestonesPage() {
  const { profile } = await requireProfile();
  await syncMilestones(profile.id);

  const [milestones, records, attempts, skills] = await Promise.all([
    prisma.milestone.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "asc" } }),
    prisma.progressRecord.findMany({
      where: { profileId: profile.id, date: { gte: addDays(startOfDay(new Date()), -30) } },
      orderBy: { date: "asc" },
    }),
    prisma.quizAttempt.findMany({
      where: { profileId: profile.id },
      orderBy: { createdAt: "asc" },
      take: 12,
    }),
    prisma.skill.findMany({ where: { profileId: profile.id }, orderBy: { updatedAt: "desc" }, take: 6 }),
  ]);

  const completed = milestones.filter((milestone) => milestone.status === "completed");
  const current = milestones.find((milestone) => milestone.status === "current");
  const upcoming = milestones.filter((milestone) => milestone.status === "upcoming");
  const percent = milestones.length ? Math.round((completed.length / milestones.length) * 100) : 0;

  // A calm 14-day activity strip: tasks completed and skill points earned.
  const days = Array.from({ length: 14 }, (_, index) => addDays(startOfDay(new Date()), index - 13));
  const activity = days.map((day) => {
    const dayRecords = records.filter(
      (record) => startOfDay(record.date).getTime() === day.getTime(),
    );
    return {
      day,
      value: dayRecords.reduce((sum, record) => sum + Math.abs(record.value), 0),
    };
  });
  const maxActivity = Math.max(1, ...activity.map((entry) => entry.value));

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Progress"
        title="Milestone Tracker"
        description="Milestones reward consistency and improvement, not just high scores. Everything here is recalculated from what you actually did."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Overall</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{percent}%</p>
          <div className="mt-2">
            <Progress value={percent} />
          </div>
        </div>
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Completed</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{completed.length}</p>
          <p className="mt-1 text-xs text-ink-500">of {milestones.length} milestones</p>
        </div>
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Next up</p>
          <p className="mt-1 truncate text-sm font-semibold text-ink-900">
            {current?.title ?? "All milestones reached"}
          </p>
          {current ? (
            <p className="mt-1 text-xs text-ink-500">
              {current.current} / {current.target}
            </p>
          ) : null}
        </div>
      </div>

      {current ? (
        <Card className="border-brand-300 bg-brand-50/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Current milestone</p>
              <p className="mt-0.5 text-base font-semibold text-ink-900">{current.title}</p>
              <p className="muted mt-0.5">{current.description}</p>
            </div>
            <Badge tone="brand">
              {current.current}/{current.target}
            </Badge>
          </div>
          <div className="mt-3">
            <Progress value={current.target ? (current.current / current.target) * 100 : 0} />
          </div>
        </Card>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <h2 className="section-title">Completed</h2>
          {completed.length === 0 ? (
            <EmptyState
              title="Nothing completed yet — and that is fine"
              description="Your first milestone is usually completing your profile. Everything else follows from small, repeated actions."
              icon="◎"
            />
          ) : (
            <ul className="space-y-2">
              {completed.map((milestone) => (
                <li key={milestone.id} className="card-tight flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-900">{milestone.title}</p>
                    <p className="muted mt-0.5">{milestone.description}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge tone="mint">done</Badge>
                    {milestone.completedAt ? (
                      <p className="mt-1 text-[11px] text-ink-500">{formatDate(milestone.completedAt)}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <h2 className="section-title pt-2">Upcoming</h2>
          {upcoming.length === 0 ? (
            <p className="muted">Nothing queued — every milestone has been reached.</p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((milestone) => (
                <li key={milestone.id} className="card-tight">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-ink-800">{milestone.title}</p>
                      <Badge tone={CATEGORY_TONE[milestone.category] ?? "neutral"}>
                        {milestone.category}
                      </Badge>
                    </div>
                    <span className="text-xs text-ink-500">
                      {milestone.current}/{milestone.target}
                    </span>
                  </div>
                  <p className="muted mt-1">{milestone.description}</p>
                  <div className="mt-2">
                    <Progress
                      value={milestone.target ? (milestone.current / milestone.target) * 100 : 0}
                      tone="brand"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="space-y-4">
          <Card>
            <h2 className="section-title">Last 14 days</h2>
            <p className="muted mt-1">Tasks completed and skill points earned, per day.</p>
            <div className="mt-3 flex h-24 items-end gap-1">
              {activity.map((entry) => (
                <div key={entry.day.toISOString()} className="flex-1" title={`${formatDate(entry.day)}: ${entry.value}`}>
                  <div
                    className={`w-full rounded-t ${entry.value > 0 ? "bg-brand-400" : "bg-ink-100"}`}
                    style={{ height: `${Math.max(4, (entry.value / maxActivity) * 96)}px` }}
                  />
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-ink-500">
              {activity.filter((entry) => entry.value > 0).length} active day
              {activity.filter((entry) => entry.value > 0).length === 1 ? "" : "s"} out of 14. Gaps are
              rest, not failure.
            </p>
          </Card>

          <Card>
            <h2 className="section-title">Assessment trend</h2>
            {attempts.length === 0 ? (
              <p className="muted mt-2">No attempts yet.</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {attempts.slice(-5).map((attempt) => (
                  <li key={attempt.id} className="flex items-center justify-between text-sm">
                    <span className="truncate text-ink-700">{attempt.domain}</span>
                    <span className="font-medium text-ink-900">
                      {attempt.score}/{attempt.total}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <LinkButton href="/quiz" variant="secondary" className="mt-3 w-full">
              Take another assessment
            </LinkButton>
          </Card>

          <Card>
            <h2 className="section-title">Skill movement</h2>
            {skills.length === 0 ? (
              <p className="muted mt-2">No skills tracked yet.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {skills.map((skill) => (
                  <li key={skill.id}>
                    <div className="flex items-center justify-between text-xs text-ink-600">
                      <span>{skill.name}</span>
                      <span>{skill.level}</span>
                    </div>
                    <Progress value={skill.level} tone={skill.level >= skill.target ? "mint" : "brand"} />
                  </li>
                ))}
              </ul>
            )}
            <LinkButton href="/skills" variant="ghost" className="mt-3 w-full">
              Manage skills
            </LinkButton>
          </Card>
        </aside>
      </div>
    </div>
  );
}
