import {
  completeTaskAction,
  deleteStudyBlockAction,
  deleteTaskAction,
  generateWeekAction,
  rescheduleMissedAction,
  updateTaskAction,
} from "@/app/actions/planner";
import { AddStudyBlockForm, AddTaskForm } from "@/components/planner-forms";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Card, EmptyState, PageHeading, Progress, SectionHeading } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getMonthlyGoals } from "@/lib/planner";
import { addDays, dateInputValue, formatDate, formatTime, isSameDay, startOfDay } from "@/lib/utils";

export const metadata = { title: "Smart Planner" };

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function PlannerPage() {
  const { profile } = await requireProfile();

  const today = startOfDay(new Date());
  const horizon = addDays(today, 13);

  const [tasks, missed, blocks, goals] = await Promise.all([
    prisma.plannerTask.findMany({
      where: { profileId: profile.id, date: { gte: today, lt: horizon } },
      orderBy: [{ date: "asc" }, { priority: "desc" }, { createdAt: "asc" }],
    }),
    prisma.plannerTask.count({
      where: { profileId: profile.id, status: "pending", date: { lt: today } },
    }),
    prisma.studySchedule.findMany({ where: { profileId: profile.id }, orderBy: { weekday: "asc" } }),
    getMonthlyGoals(profile),
  ]);

  const week = Array.from({ length: 7 }, (_, index) => addDays(today, index));
  const completedThisWeek = tasks.filter((task) => task.status === "completed").length;
  const totalThisWeek = tasks.filter((task) => task.date < addDays(today, 7)).length;
  const todayIso = dateInputValue(today);

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Plan"
        title="Smart Planner"
        description={`Built around ${profile.studyHoursPerDay}h a day and a ${profile.preferredStudyTime} study habit. Three focused blocks maximum, with breaks.`}
        action={
          <div className="flex flex-wrap gap-2">
            <form action={generateWeekAction}>
              <SubmitButton variant="secondary" pendingLabel="Planning…">
                Generate my week
              </SubmitButton>
            </form>
            <form action={rescheduleMissedAction}>
              <SubmitButton pendingLabel="Rescheduling…">Reschedule missed</SubmitButton>
            </form>
          </div>
        }
      />

      {missed > 0 ? (
        <Card className="border-warm-400/40 bg-warm-100/70">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-warm-600">
                {missed} task{missed === 1 ? "" : "s"} slipped past their day
              </p>
              <p className="mt-0.5 text-sm text-ink-700">
                That is normal — plans move. Nothing is lost and nothing is counted against you.
              </p>
            </div>
            <form action={rescheduleMissedAction}>
              <SubmitButton variant="secondary" pendingLabel="Moving…">
                Move them forward
              </SubmitButton>
            </form>
          </div>
        </Card>
      ) : null}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-ink-900">This week</p>
          <Badge tone="brand">
            {completedThisWeek} done · {Math.max(0, totalThisWeek - completedThisWeek)} to go
          </Badge>
        </div>
        <div className="mt-3">
          <Progress
            value={totalThisWeek ? (completedThisWeek / totalThisWeek) * 100 : 0}
            label="Week completion"
          />
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <SectionHeading title="Your week" description="Tap the circle to complete a block." />

          <div className="space-y-3">
            {week.map((date) => {
              const dayTasks = tasks.filter((task) => isSameDay(task.date, date));
              const isToday = isSameDay(date, today);
              const weekday = WEEKDAYS[(date.getDay() + 6) % 7];

              return (
                <div
                  key={date.toISOString()}
                  className={`rounded-2xl border p-4 ${
                    isToday ? "border-brand-300 bg-brand-50/40" : "border-ink-200 bg-white"
                  }`}
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-ink-900">
                        {weekday} · {formatDate(date)}
                      </span>
                      {isToday ? <Badge tone="brand">today</Badge> : null}
                    </div>
                    <span className="text-xs text-ink-500">
                      {dayTasks.length} task{dayTasks.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  {dayTasks.length === 0 ? (
                    <p className="text-xs text-ink-500">
                      Free. Rest is part of the plan — or add your own task.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {dayTasks.map((task) => (
                        <li
                          key={task.id}
                          className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-ink-100 px-3 py-2"
                        >
                          <div className="flex min-w-0 flex-1 gap-2.5">
                            <form action={completeTaskAction}>
                              <input type="hidden" name="taskId" value={task.id} />
                              <button
                                type="submit"
                                aria-label={
                                  task.status === "completed"
                                    ? `Mark ${task.title} as not done`
                                    : `Mark ${task.title} as done`
                                }
                                className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] transition ${
                                  task.status === "completed"
                                    ? "border-mint-500 bg-mint-500 text-white"
                                    : "border-ink-300 text-transparent hover:border-brand-400"
                                }`}
                              >
                                ✓
                              </button>
                            </form>
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-medium ${
                                  task.status === "completed"
                                    ? "text-ink-400 line-through"
                                    : "text-ink-900"
                                }`}
                              >
                                {task.title}
                              </p>
                              {task.description ? (
                                <p className="mt-0.5 line-clamp-2 text-xs text-ink-600">{task.description}</p>
                              ) : null}
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <Badge tone="neutral">{task.category}</Badge>
                                <Badge tone={task.priority === "high" ? "warm" : "neutral"}>
                                  {task.priority}
                                </Badge>
                                <span className="text-[11px] text-ink-500">{task.durationMin} min</span>
                                {task.rescheduledCount > 0 ? (
                                  <span className="text-[11px] text-ink-500">
                                    moved {task.rescheduledCount}×
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <form action={updateTaskAction} className="flex items-center gap-1">
                              <input type="hidden" name="taskId" value={task.id} />
                              <select
                                name="priority"
                                defaultValue={task.priority}
                                aria-label={`Priority of ${task.title}`}
                                className="input w-auto px-1.5 py-1 text-[11px]"
                              >
                                <option value="low">low</option>
                                <option value="medium">med</option>
                                <option value="high">high</option>
                              </select>
                              <input
                                type="date"
                                name="date"
                                defaultValue={dateInputValue(task.date)}
                                aria-label={`Move ${task.title} to another date`}
                                className="input w-auto px-1.5 py-1 text-[11px]"
                              />
                              <button type="submit" className="btn-secondary btn-sm">
                                Save
                              </button>
                            </form>
                            <form action={deleteTaskAction}>
                              <input type="hidden" name="taskId" value={task.id} />
                              <button
                                type="submit"
                                className="btn-ghost btn-sm text-ink-400"
                                aria-label={`Remove ${task.title}`}
                              >
                                ✕
                              </button>
                            </form>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>

          {tasks.length === 0 ? (
            <EmptyState
              title="The plan is empty"
              description="Generate a week from your roadmap, or add a task you already know you need to do."
              icon="◷"
            />
          ) : null}
        </section>

        <aside className="space-y-4">
          <Card>
            <h2 className="section-title">Add your own task</h2>
            <div className="mt-3">
              <AddTaskForm defaultDate={todayIso} />
            </div>
          </Card>

          <Card>
            <h2 className="section-title">Study blocks</h2>
            <p className="muted mt-1">
              The planner only schedules inside these windows. No blocks means it uses your preferred
              study time.
            </p>
            {blocks.length === 0 ? (
              <p className="muted mt-3">No fixed blocks yet.</p>
            ) : (
              <ul className="mt-3 space-y-1.5">
                {blocks.map((block) => (
                  <li
                    key={block.id}
                    className="flex items-center justify-between rounded-xl border border-ink-100 px-2.5 py-1.5"
                  >
                    <span className="text-sm text-ink-800">
                      {WEEKDAYS[block.weekday - 1]} · {formatTime(block.startTime)}–{formatTime(block.endTime)}
                    </span>
                    <form action={deleteStudyBlockAction}>
                      <input type="hidden" name="blockId" value={block.id} />
                      <button
                        type="submit"
                        className="text-xs text-ink-400 hover:text-red-600"
                        aria-label="Remove study block"
                      >
                        ✕
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 border-t border-ink-100 pt-4">
              <AddStudyBlockForm />
            </div>
          </Card>

          <Card>
            <h2 className="section-title">Monthly career goals</h2>
            {goals.length === 0 ? (
              <p className="muted mt-2">Goals appear once your roadmap and opportunities exist.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {goals.map((goal) => (
                  <li key={goal.title}>
                    <p className="text-sm font-medium text-ink-800">{goal.title}</p>
                    <p className="text-xs text-ink-500">{goal.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
