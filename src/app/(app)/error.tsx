"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surfaced in the server/browser console for debugging; never shown raw.
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg py-10 text-center">
      <p className="text-3xl" aria-hidden>
        ⚠
      </p>
      <h1 className="mt-3 text-xl font-semibold text-ink-900">Something broke on this page</h1>
      <p className="muted mt-2">
        Your saved data is unaffected. Try again — if it keeps failing, the server log has the detail.
      </p>
      {error.digest ? (
        <p className="mt-2 text-xs text-ink-400">Reference: {error.digest}</p>
      ) : null}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/dashboard" className="btn-secondary">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
