export default function AppLoading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <div className="h-7 w-56 animate-pulse rounded-lg bg-ink-200" />
      <div className="h-4 w-80 animate-pulse rounded bg-ink-100" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 animate-pulse rounded-2xl bg-ink-100" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-64 animate-pulse rounded-2xl bg-ink-100 lg:col-span-2" />
        <div className="h-64 animate-pulse rounded-2xl bg-ink-100" />
      </div>
      <p className="text-xs text-ink-500">Loading your plan…</p>
    </div>
  );
}
