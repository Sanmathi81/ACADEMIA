import { regenerateRoadmapAction, toggleTopicAction } from "@/app/actions/learning";
import { Badge, Card, EmptyState, LinkButton, PageHeading, Progress } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata = { title: "My Learning Roadmap" };

const STATUS_TONE = {
  completed: "mint",
  in_progress: "brand",
  pending: "neutral",
} as const;

export default async function RoadmapPage() {
  const { profile } = await requireProfile();

  const roadmap = await prisma.learningRoadmap.findFirst({
    where: { profileId: profile.id, status: "active" },
    orderBy: { createdAt: "desc" },
    include: {
      stages: {
        orderBy: { order: "asc" },
        include: { topics: { orderBy: { order: "asc" } } },
      },
    },
  });

  const allTopics = roadmap?.stages.flatMap((stage) => stage.topics) ?? [];
  const doneTopics = allTopics.filter((topic) => topic.status === "completed");
  const totalHours = allTopics.reduce((sum, topic) => sum + topic.estHours, 0);
  const doneHours = doneTopics.reduce((sum, topic) => sum + topic.estHours, 0);

  return (
    <div className="space-y-5">
      <PageHeading
        eyebrow="Learning"
        title="My Learning Roadmap"
        description={
          roadmap
            ? roadmap.summary
            : "No roadmap yet. One is generated from your target role and current level."
        }
        action={
          <form action={regenerateRoadmapAction}>
            <SubmitButton variant="secondary" pendingLabel="Rebuilding…">
              {roadmap ? "Regenerate for my goal" : "Generate roadmap"}
            </SubmitButton>
          </form>
        }
      />

      {!roadmap ? (
        <EmptyState
          title="Your roadmap is one click away"
          description="ACADEMIA builds the stages from your dream job, department and self-rated level. Regenerate any time you change direction."
          action={<LinkButton href="/profile">Check your goal</LinkButton>}
          icon="◎"
        />
      ) : (
        <>
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-ink-900">{roadmap.targetRole}</p>
                <p className="muted mt-0.5">
                  {roadmap.stages.length} stages · {allTopics.length} topics · about {totalHours}h total
                </p>
              </div>
              <Badge tone="brand">{doneTopics.length}/{allTopics.length} topics done</Badge>
            </div>
            <div className="mt-4">
              <Progress
                value={allTopics.length ? (doneTopics.length / allTopics.length) * 100 : 0}
                label={`${doneHours}h of ${totalHours}h complete`}
              />
            </div>
          </Card>

          <ol className="space-y-4">
            {roadmap.stages.map((stage, index) => {
              const done = stage.topics.filter((topic) => topic.status === "completed").length;
              const percent = stage.topics.length ? (done / stage.topics.length) * 100 : 0;

              return (
                <li key={stage.id}>
                  <Card className={stage.status === "in_progress" ? "border-brand-300" : ""}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex gap-3">
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            stage.status === "completed"
                              ? "bg-mint-100 text-mint-600"
                              : stage.status === "in_progress"
                                ? "bg-brand-600 text-white"
                                : "bg-ink-100 text-ink-500"
                          }`}
                        >
                          {stage.status === "completed" ? "✓" : index + 1}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-ink-900">{stage.title}</p>
                          <p className="muted mt-0.5 max-w-xl">{stage.description}</p>
                        </div>
                      </div>
                      <Badge tone={STATUS_TONE[stage.status as keyof typeof STATUS_TONE] ?? "neutral"}>
                        {stage.status.replace("_", " ")}
                      </Badge>
                    </div>

                    <div className="mt-4">
                      <Progress value={percent} label={`${done} of ${stage.topics.length} topics`} />
                    </div>

                    <ul className="mt-4 space-y-1.5">
                      {stage.topics.map((topic) => {
                        const complete = topic.status === "completed";
                        return (
                          <li
                            key={topic.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 px-3 py-2"
                          >
                            <form action={toggleTopicAction} className="flex min-w-0 flex-1 items-center gap-2.5">
                              <input type="hidden" name="topicId" value={topic.id} />
                              <button
                                type="submit"
                                aria-label={complete ? `Mark ${topic.title} as not done` : `Mark ${topic.title} as done`}
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[11px] transition ${
                                  complete
                                    ? "border-mint-500 bg-mint-500 text-white"
                                    : "border-ink-300 text-transparent hover:border-brand-400"
                                }`}
                              >
                                ✓
                              </button>
                              <span
                                className={`min-w-0 truncate text-sm ${
                                  complete ? "text-ink-400 line-through" : "text-ink-800"
                                }`}
                              >
                                {topic.title}
                              </span>
                            </form>

                            <div className="flex items-center gap-3">
                              <span className="text-xs text-ink-500">{topic.estHours}h</span>
                              {topic.resourceUrl ? (
                                <a
                                  href={topic.resourceUrl}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  className="text-xs font-semibold text-brand-600 hover:underline"
                                >
                                  Resource ↗
                                </a>
                              ) : null}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </Card>
                </li>
              );
            })}
          </ol>

          <Card className="bg-ink-50">
            <p className="text-sm font-semibold text-ink-900">How this roadmap adapts</p>
            <p className="muted mt-1">
              Topics below your self-rated level are hidden, so a beginner sees the foundations and an
              advanced student starts further in. Completing a topic nudges the matching skill up by a
              few points, and finishing every topic in a stage unlocks the next one.
            </p>
          </Card>
        </>
      )}
    </div>
  );
}
