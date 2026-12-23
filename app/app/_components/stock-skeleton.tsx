export function StockSkeleton() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <div className="mb-4 h-4 w-48 rounded bg-line" />

      <div className="mb-3 flex flex-wrap gap-2">
        {[20, 24, 16, 28, 20, 24, 16].map((w, i) => (
          <div key={i} className="h-9 rounded-full bg-line" style={{ width: `${w * 4}px` }} />
        ))}
      </div>

      <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
        <div className="h-11 min-w-[220px] flex-1 rounded-lg bg-line" />
        <div className="h-11 w-32 rounded-lg bg-line" />
        <div className="h-11 w-32 rounded-lg bg-line" />
        <div className="h-11 w-36 rounded-lg bg-line" />
        <div className="h-11 w-36 rounded-lg bg-line" />
      </div>

      <div className="mb-1.5 h-4 w-20 rounded bg-line" />

      <div className="overflow-hidden rounded-xl border border-line">
        <div className="flex gap-4 border-b border-line bg-soft px-2 py-2.5">
          <div className="h-3 w-24 rounded bg-line" />
          <div className="ml-auto h-3 w-16 rounded bg-line" />
          <div className="h-3 w-16 rounded bg-line" />
        </div>
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line px-2 py-3 last:border-b-0">
            <div className="h-3.5 w-full max-w-xs rounded bg-line" />
            <div className="ml-auto h-3.5 w-14 rounded bg-line" />
            <div className="h-3.5 w-14 rounded bg-line" />
          </div>
        ))}
      </div>
    </div>
  );
}
