/** Yield by maturity, short to long. Values sit on the points, so it needs no axis. */
export function YieldCurve({ yields, label }: { yields: Record<string, number>; label: string }) {
  const points = Object.entries(yields)
  const values = points.map(([, v]) => v)
  const low = Math.min(...values)
  const span = Math.max(...values) - low || 1
  const x = (i: number) => ((i + 0.5) / points.length) * 100
  const y = (v: number) => 74 - ((v - low) / span) * 44
  return (
    <figure>
      <figcaption className="text-muted-foreground text-sm">{label}</figcaption>
      <div className="relative h-24" role="img" aria-label={points.map(([m, v]) => `${m} ${v}%`).join(", ")}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
          <path d={points.map(([, v], i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join("")} fill="none" stroke="currentColor" strokeWidth="1.75" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
        {points.map(([m, v], i) => (
          <span key={m} aria-hidden="true">
            <span className="bg-foreground absolute size-1.5 -translate-1/2 rounded-full" style={{ left: `${x(i)}%`, top: `${y(v)}%` }} />
            <span className="absolute -translate-x-1/2 text-xs font-medium" style={{ left: `${x(i)}%`, top: `calc(${y(v)}% - 1.35rem)` }}>
              {v}%
            </span>
            <span className="text-muted-foreground absolute bottom-0 -translate-x-1/2 text-xs" style={{ left: `${x(i)}%` }}>
              {m}
            </span>
          </span>
        ))}
      </div>
    </figure>
  )
}
