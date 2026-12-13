"use client";

import Link from "next/link";
import { useState } from "react";

type Question = {
  id: string;
  prompt: string;
  options: string[];
  topic: string;
  hint: string;
};

type Result = {
  questionId: string;
  topic: string;
  prompt: string;
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  correct: boolean;
  explanation: string;
  hint: string;
};

type Submission = {
  score: number;
  total: number;
  percent: number;
  weakTopics: string[];
  results: Result[];
  recommended: string[];
};

export function QuizRunner({
  domain,
  difficulty,
  questions,
}: {
  domain: string;
  difficulty: string;
  questions: Question[];
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);

  const current = questions[index];
  const answeredCount = Object.keys(answers).length;

  async function submit() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain,
          difficulty,
          answers: Object.entries(answers).map(([questionId, selectedIndex]) => ({
            questionId,
            selectedIndex,
          })),
        }),
      });
      const data = (await response.json()) as Submission & { error?: string };
      if (!response.ok) {
        setError(data.error ?? "The quiz could not be submitted.");
        return;
      }
      setSubmission(data);
    } catch {
      setError("Network problem — your answers were not submitted.");
    } finally {
      setPending(false);
    }
  }

  if (submission) {
    return (
      <div className="space-y-4">
        <div className="card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                {domain} · {difficulty}
              </p>
              <p className="mt-1 text-2xl font-semibold text-ink-900">
                {submission.score} / {submission.total}
                <span className="ml-2 text-base font-medium text-ink-500">({submission.percent}%)</span>
              </p>
            </div>
            <Link href="/quiz" className="btn-secondary btn-sm">
              Another round
            </Link>
          </div>
          <p className="muted mt-2">
            {submission.percent >= 80
              ? "Strong round. Try the next difficulty, or a domain you have not tested."
              : submission.percent >= 50
                ? "A working base. The explanations below show exactly which ideas to revisit."
                : "Early rounds are for finding gaps — that is what this just did. Read each explanation once, then retake."}
          </p>
        </div>

        {submission.weakTopics.length > 0 ? (
          <div className="card border-warm-400/40 bg-warm-100/60">
            <p className="text-sm font-semibold text-warm-600">Weak topics</p>
            <p className="mt-1 text-sm text-ink-700">{submission.weakTopics.join(" · ")}</p>
            <ul className="mt-2 space-y-1 text-sm text-ink-700">
              {submission.recommended.map((item) => (
                <li key={item}>· {item}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="card border-mint-500/30 bg-mint-100/60">
            <p className="text-sm font-semibold text-mint-600">No weak topics in this set.</p>
            <p className="mt-1 text-sm text-ink-700">{submission.recommended[0]}</p>
          </div>
        )}

        <div className="space-y-3">
          {submission.results.map((result, resultIndex) => (
            <div key={result.questionId} className="card">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-ink-900">
                  {resultIndex + 1}. {result.prompt}
                </p>
                <span
                  className={`badge ${result.correct ? "badge-mint" : "bg-red-50 text-red-700"}`}
                >
                  {result.correct ? "correct" : "incorrect"}
                </span>
              </div>
              <ul className="mt-3 space-y-1.5">
                {result.options.map((option, optionIndex) => {
                  const isCorrect = optionIndex === result.correctIndex;
                  const isChosen = optionIndex === result.selectedIndex;
                  return (
                    <li
                      key={option}
                      className={`rounded-lg border px-3 py-1.5 text-sm ${
                        isCorrect
                          ? "border-mint-500/50 bg-mint-100/60 text-ink-900"
                          : isChosen
                            ? "border-red-300 bg-red-50 text-ink-900"
                            : "border-ink-100 text-ink-600"
                      }`}
                    >
                      {option}
                      {isCorrect ? <span className="ml-2 text-xs font-semibold text-mint-600">correct answer</span> : null}
                      {isChosen && !isCorrect ? (
                        <span className="ml-2 text-xs font-semibold text-red-600">your answer</span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-sm text-ink-700">
                <span className="font-semibold text-ink-900">Why: </span>
                {result.explanation}
              </p>
              <p className="mt-1 text-xs text-ink-500">Topic: {result.topic}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
            {domain} · {difficulty}
          </p>
          <p className="text-xs text-ink-500">
            {answeredCount} of {questions.length} answered
          </p>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ink-100">
          <div
            className="h-full rounded-full bg-brand-500 transition-[width]"
            style={{ width: `${(answeredCount / questions.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="card">
        <p className="text-xs font-semibold text-brand-600">
          Question {index + 1} of {questions.length} · {current.topic}
        </p>
        <p className="mt-2 text-base font-medium leading-relaxed text-ink-900">{current.prompt}</p>

        <div className="mt-4 space-y-2">
          {current.options.map((option, optionIndex) => {
            const selected = answers[current.id] === optionIndex;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setAnswers((prev) => ({ ...prev, [current.id]: optionIndex }))}
                className={`block w-full rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                  selected
                    ? "border-brand-500 bg-brand-50 font-medium text-brand-700"
                    : "border-ink-200 text-ink-700 hover:border-ink-300 hover:bg-ink-50"
                }`}
                aria-pressed={selected}
              >
                {option}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRevealed((prev) => ({ ...prev, [current.id]: !prev[current.id] }))}
            className="btn-ghost btn-sm"
          >
            {revealed[current.id] ? "Hide hint" : "Need a hint?"}
          </button>
          {revealed[current.id] ? (
            <p className="text-xs text-ink-600">💡 {current.hint}</p>
          ) : null}
        </div>
      </div>

      {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIndex((value) => Math.max(0, value - 1))}
          disabled={index === 0}
          className="btn-secondary btn-sm"
        >
          ← Previous
        </button>

        <div className="flex items-center gap-2">
          {index < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setIndex((value) => Math.min(questions.length - 1, value + 1))}
              className="btn-primary btn-sm"
            >
              Next →
            </button>
          ) : null}
          <button
            type="button"
            onClick={submit}
            disabled={pending || answeredCount === 0}
            className="btn-primary btn-sm"
          >
            {pending ? "Grading…" : `Submit (${answeredCount}/${questions.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}
