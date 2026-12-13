import Link from "next/link";

import { QuizRunner } from "@/components/quiz-runner";
import { Badge, Card, EmptyState, LinkButton, PageHeading, Progress } from "@/components/ui";
import { requireProfile } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, parseList } from "@/lib/utils";

export const metadata = { title: "Quiz & Assessment" };

const DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;

const RECOMMENDED_DOMAINS: Record<string, string[]> = {
  ai: ["AI & Data Science", "Programming", "Aptitude"],
  data: ["AI & Data Science", "Aptitude", "Logical Reasoning"],
  web: ["Web Development", "Programming", "Technical Interview"],
  mobile: ["Programming", "Technical Interview", "Logical Reasoning"],
  cyber: ["Cybersecurity", "Programming", "Technical Interview"],
  biotech: ["Biotechnology", "Aptitude", "Logical Reasoning"],
  health: ["Biotechnology", "Aptitude", "Technical Interview"],
  core: ["Programming", "Aptitude", "Logical Reasoning"],
  business: ["Aptitude", "Logical Reasoning", "Technical Interview"],
  design: ["Aptitude", "Logical Reasoning", "Technical Interview"],
  general: ["Programming", "Aptitude", "Logical Reasoning"],
};

export default async function QuizPage({
  searchParams,
}: {
  searchParams: Promise<{ domain?: string; difficulty?: string }>;
}) {
  const { profile } = await requireProfile();
  const params = await searchParams;

  const difficulty = DIFFICULTIES.includes(params.difficulty as (typeof DIFFICULTIES)[number])
    ? (params.difficulty as string)
    : "beginner";
  const domain = params.domain;

  const [questions, attempts, counts] = await Promise.all([
    domain
      ? prisma.quizQuestion.findMany({
          where: { domain, difficulty, kind: { in: ["mcq", "aptitude", "reasoning", "interview"] } },
          take: 10,
        })
      : Promise.resolve([]),
    prisma.quizAttempt.findMany({
      where: { profileId: profile.id },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.quizQuestion.groupBy({
      by: ["domain"],
      where: { kind: { in: ["mcq", "aptitude", "reasoning", "interview"] } },
      _count: { _all: true },
    }),
  ]);

  const weakTopics = [...new Set(attempts.flatMap((attempt) => parseList(attempt.weakTopics)))].slice(0, 6);
  const averageScore = attempts.length
    ? Math.round(
        (attempts.reduce((sum, attempt) => sum + attempt.score / Math.max(1, attempt.total), 0) /
          attempts.length) *
          100,
      )
    : 0;

  if (domain && questions.length > 0) {
    return (
      <div className="space-y-5">
        <PageHeading
          eyebrow="Assessment"
          title={domain}
          description="Answers are graded on the server, so the correct options are not in the page source. Hints are available before you commit."
          action={
            <Link href="/quiz" className="btn-secondary btn-sm">
              Exit quiz
            </Link>
          }
        />
        <QuizRunner
          domain={domain}
          difficulty={difficulty}
          questions={questions.map((question) => ({
            id: question.id,
            prompt: question.prompt,
            options: JSON.parse(question.options) as string[],
            topic: question.topic,
            hint: question.hint,
          }))}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Assessment"
        title="Quiz & Assessment"
        description="Short, focused rounds. After each one you get the explanations, the topics that need work, and what to practise next."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Attempts</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{attempts.length}</p>
        </div>
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Recent average</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{averageScore}%</p>
        </div>
        <div className="card-tight">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Weak topics</p>
          <p className="mt-1 text-2xl font-semibold text-ink-900">{weakTopics.length}</p>
        </div>
      </div>

      {weakTopics.length > 0 ? (
        <Card className="border-warm-400/40 bg-warm-100/50">
          <p className="text-sm font-semibold text-warm-600">Topics to revisit</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {weakTopics.map((topic) => (
              <Badge key={topic} tone="warm">
                {topic}
              </Badge>
            ))}
          </div>
          <p className="mt-2 text-sm text-ink-700">
            These come from the questions you missed. Your mentor and planner use them too.
          </p>
        </Card>
      ) : null}

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title">Pick a domain</h2>
          <div className="flex gap-1.5">
            {DIFFICULTIES.map((level) => (
              <Link
                key={level}
                href={`/quiz?difficulty=${level}`}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  difficulty === level ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"
                }`}
              >
                {level}
              </Link>
            ))}
          </div>
        </div>

        {counts.length === 0 ? (
          <EmptyState
            title="The question bank is empty"
            description="Run `npm run db:seed` to load the assessment bank."
            icon="◎"
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {counts.map((entry) => {
              const recommended = RECOMMENDED_DOMAINS[
                (profile.domain || "").toLowerCase().includes("ai") ? "ai" : "general"
              ]?.includes(entry.domain);
              return (
                <li key={entry.domain} className="card-tight flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink-900">{entry.domain}</p>
                    <p className="text-xs text-ink-500">
                      {entry._count._all} questions · {difficulty}
                      {recommended ? " · fits your domain" : ""}
                    </p>
                  </div>
                  <Link
                    href={`/quiz?domain=${encodeURIComponent(entry.domain)}&difficulty=${difficulty}`}
                    className="btn-primary btn-sm shrink-0"
                  >
                    Start
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div>
        <h2 className="section-title mb-3">Recent attempts</h2>
        {attempts.length === 0 ? (
          <EmptyState
            title="No attempts yet"
            description="A baseline score is useful even if it is low — it tells us where to start."
            icon="✓"
          />
        ) : (
          <ul className="space-y-2">
            {attempts.map((attempt) => (
              <li key={attempt.id} className="card-tight">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-ink-900">
                      {attempt.domain} · {attempt.difficulty}
                    </p>
                    <p className="text-xs text-ink-500">{formatDate(attempt.createdAt)}</p>
                  </div>
                  <div className="w-40">
                    <Progress
                      value={attempt.total ? (attempt.score / attempt.total) * 100 : 0}
                      label={`${attempt.score}/${attempt.total}`}
                      tone={attempt.score / Math.max(1, attempt.total) >= 0.8 ? "mint" : "brand"}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Card className="bg-ink-50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-ink-900">Want interview-style practice?</p>
            <p className="muted mt-0.5">
              The mentor can ask one question at a time and give feedback on your answer.
            </p>
          </div>
          <LinkButton href="/mentor?mode=interview" variant="secondary">
            Practise with the mentor
          </LinkButton>
        </div>
      </Card>
    </div>
  );
}
