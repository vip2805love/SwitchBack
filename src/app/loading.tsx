// Skeleton shaped like the real page, so nothing jumps around on load.
export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <div aria-hidden="true">
        <div className="skeleton-bar mb-2 h-9 w-64 rounded-lg bg-line-soft" />
        <div className="skeleton-bar mb-6 h-4 w-40 rounded bg-line-soft" />
        <div className="grid gap-5 lg:grid-cols-[1.9fr_1fr]">
          <div className="skeleton-bar h-64 rounded-2xl bg-line-soft sm:h-80" />
          <div className="skeleton-bar h-64 rounded-2xl bg-line-soft sm:h-80" />
        </div>
        <div className="skeleton-bar mt-8 h-64 rounded-2xl bg-line-soft" />
      </div>
    </main>
  );
}
