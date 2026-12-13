"use client";

import { useState, useTransition } from "react";

import { recordChallengeAction } from "@/app/actions/quiz";

type Challenge = {
  id: string;
  prompt: string;
  options: string[];
  topic: string;
  difficulty: string;
  hint: string;
};

/**
 * Arena card: hints come before the answer, and the explanation only appears
 * after the student commits to a choice.
 */
export function ArenaChallenge({ challenge }: { challenge: Challenge }) {
  const [hints, setHints] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<{ correct: boolean; explanation: string; correctIndex: number } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function choose(index: number) {
    if (result || pending) return;
    setSelected(index);
    setError(null);

    startTransition(async () => {
      const outcome = await recordChallengeAction({
        questionId: challenge.id,
        selectedIndex: index,
        hintsUsed: hints,
      });

      if ("error" in outcome) {
        setError(outcome.error);
        setSelected(null);
        return;
      }
      setResult(outcome);
    });
  }

  return (
    <div className="card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-brand-600">
          {challenge.topic} · {challenge.difficulty}
        </span>
        {result ? (
          <span className={`badge ${result.correct ? "badge-mint" : "bg-red-50 text-red-700"}`}>
            {result.correct ? "solved" : "not yet"}
          </span>
        ) : null}
      </div>

      <p className="mt-2 text-sm font-medium leading-relaxed text-ink-900">{challenge.prompt}</p>

      <div className="mt-3 space-y-1.5">
        {challenge.options.map((option, index) => {
          const isChosen = selected === index;
          const isCorrect = result ? result.correctIndex === index : false;
          return (
            <button
              key={option}
              type="button"
              onClick={() => choose(index)}
              disabled={Boolean(result) || pending}
              className={`block w-full rounded-xl border px-3 py-2 text-left text-sm transition disabled:cursor-default ${
                result && isCorrect
                  ? "border-mint-500/60 bg-mint-100/60 text-ink-900"
                  : result && isChosen
                    ? "border-red-300 bg-red-50 text-ink-900"
                    : isChosen
                      ? "border-brand-400 bg-brand-50 text-brand-700"
                      : "border-ink-200 text-ink-700 hover:border-ink-300 hover:bg-ink-50"
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!result ? (
          <button
            type="button"
            onClick={() => setHints((value) => Math.min(value + 1, 3))}
            className="btn-ghost btn-sm"
          >
            {hints === 0 ? "Give me a hint" : "More of a nudge"}
          </button>
        ) : null}
        {hints > 0 && !result ? <p className="text-xs text-ink-600">💡 {challenge.hint}</p> : null}
        {pending ? <span className="text-xs text-ink-500">Checking…</span> : null}
      </div>

      {result ? (
        <div
          className={`mt-3 rounded-xl border px-3 py-2.5 text-sm ${
            result.correct
              ? "border-mint-500/40 bg-mint-100/50 text-ink-800"
              : "border-warm-400/40 bg-warm-100/60 text-ink-800"
          }`}
        >
          <p className="font-semibold text-ink-900">
            {result.correct ? "Correct." : "Not quite — here is the reasoning."}
          </p>
          <p className="mt-1">{result.explanation}</p>
        </div>
      ) : null}

      {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
