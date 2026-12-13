import { ArenaChallenge } from "@/components/arena-challenge";
import { Badge, Card, EmptyState, LinkButton, PageHeading } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata = { title: "Problem-Solving Arena" };

const GROUPS = [
  {
    id: "programming",
    title: "Programming & reasoning about code",
    description: "Complexity, data structures, debugging strategy. Hints first, explanation after you commit.",
  },
  {
    id: "reasoning",
    title: "Logical reasoning",
    description: "Series, syllogisms, arrangements. The same patterns that appear in placement tests.",
  },
  {
    id: "aptitude",
    title: "Quantitative aptitude",
    description: "Percentages, ratios, time-and-work, probability — practised the way they are asked.",
  },
];

export default async function ArenaPage() {
  const { profile } = await requireProfile();

  const [challenges, attempts] = await Promise.all([
    prisma.quizQuestion.findMany({
      where: { kind: { in: ["programming", "reasoning", "aptitude"] } },
      orderBy: [{ kind: "asc" }, { difficulty: "asc" }],
    }),
    prisma.challengeAttempt.findMany({
      where: { profileId: profile.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const solved = attempts.filter((attempt) => attempt.solved).length;
  const attemptedIds = new Set(attempts.map((attempt) => attempt.questionId));
  const solvedRate = attempts.length ? Math.round((solved / attempts.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Practice"
        title="Problem-Solving Arena"
        description="Every challenge gives you a nudge before the answer. Attempts are recorded so weak areas show up in your profile and mentor context."
        action={<LinkButton href="/quiz" variant="secondary">Take a timed-style quiz</LinkButton>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Attempted</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{attemptedIds.size}</p>
        </div>
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Solved</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{solved}</p>
        </div>
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Solve rate</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{solvedRate}%</p>
        </div>
      </div>

      {challenges.length === 0 ? (
        <EmptyState
          title="No challenges loaded"
          description="Run `npm run db:seed` to load the challenge bank."
          icon="◎"
        />
      ) : (
        GROUPS.map((group) => {
          const items = challenges.filter((challenge) => challenge.kind === group.id);
          if (items.length === 0) return null;

          return (
            <section key={group.id}>
              <div className="mb-3">
                <h2 className="section-title">{group.title}</h2>
                <p className="muted mt-0.5">{group.description}</p>
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                {items.map((challenge) => (
                  <ArenaChallenge
                    key={challenge.id}
                    challenge={{
                      id: challenge.id,
                      prompt: challenge.prompt,
                      options: JSON.parse(challenge.options) as string[],
                      topic: challenge.topic,
                      difficulty: challenge.difficulty,
                      hint: challenge.hint,
                    }}
                  />
                ))}
              </div>
            </section>
          );
        })
      )}

      <Card className="bg-ink-50">
        <h2 className="section-title">How to use this well</h2>
        <ul className="muted mt-2 space-y-1.5">
          <li>· Answer before revealing the explanation — the attempt is what teaches you.</li>
          <li>· If you are stuck, take one hint and try again before giving up.</li>
          <li>
            · Attempts are stored, so after a week you can see which topics repeat.{" "}
            <Badge tone="neutral">{attemptedIds.size} distinct challenges tried</Badge>
          </li>
        </ul>
      </Card>
    </div>
  );
}
