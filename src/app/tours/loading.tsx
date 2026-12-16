/** Tours route loading state: card-shaped skeletons. */
export default function ToursLoading() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8" aria-busy="true">
      <span className="sr-only">Loading tours…</span>
      <div aria-hidden="true">
        <div className="skeleton-bar mb-2 h-9 w-32 rounded-lg bg-line-soft" />
        <div className="skeleton-bar mb-6 h-4 w-44 rounded bg-line-soft" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-line bg-card">
              <div className="skeleton-bar h-44 bg-line-soft" />
              <div className="space-y-3 p-5">
                <div className="skeleton-bar h-5 w-3/4 rounded bg-line-soft" />
                <div className="skeleton-bar h-4 w-1/2 rounded bg-line-soft" />
                <div className="skeleton-bar h-4 w-full rounded bg-line-soft" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
