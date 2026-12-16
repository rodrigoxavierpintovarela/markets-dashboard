import { memo, useMemo } from "react"
import { startIndex } from "@/lib/indicators"
import type { Bar, Period } from "@/lib/types"
import { cn } from "@/lib/utils"

const W = 96
const H = 28

/** The period's price path. The dashed line is where the period started. */
export const Spark = memo(function Spark({ bars, period, className }: { bars?: Bar[]; period: Period; className?: string }) {
  const line = useMemo(() => {
    if (!bars || bars.length < 2) return null
    // A single day has one point in daily data, so it borrows the last month for context, in grey.
    const from = startIndex(bars, period === "1D" ? "1M" : period)
    if (from < 0) return null
    const all = bars.slice(from)
    const step = Math.max(1, Math.floor(all.length / 60))
    const points = all.filter((_, i) => i % step === 0 || i === all.length - 1).map((b) => b.close)
    const [low, high] = [Math.min(...points), Math.max(...points)]
    const y = (v: number) => H - 2 - ((v - low) / (high - low || 1)) * (H - 4)
    return { d: points.map((v, i) => `${i ? "L" : "M"}${((i / (points.length - 1)) * W).toFixed(1)} ${y(v).toFixed(1)}`).join(""), start: y(points[0]), tone: period === "1D" ? "text-muted-foreground" : points.at(-1)! >= points[0] ? "text-up" : "text-down" }
  }, [bars, period])
  if (!line) return <span className={cn("block h-7 w-24", className)} />
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={cn("block h-7 w-24", line.tone, className)} aria-hidden="true">
      <line x1="0" x2={W} y1={line.start} y2={line.start} stroke="var(--border)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
      <path d={line.d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
})
