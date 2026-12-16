import { Notice } from "@/components/box"
import { Change } from "@/components/change"
import { money } from "@/lib/format"
import { useRatings, useTargets } from "@/lib/market"
import type { Ratings } from "@/lib/types"

const GRADES = [
  { key: "strongBuy", name: "Strong buy", className: "bg-up" },
  { key: "buy", name: "Buy", className: "bg-up/55" },
  { key: "hold", name: "Hold", className: "bg-input/60" },
  { key: "sell", name: "Sell", className: "bg-down/55" },
  { key: "strongSell", name: "Strong sell", className: "bg-down" },
] as const

/** Where analysts think the price goes in a year, and what they advise. */
export function Analysts({ symbol, price }: { symbol: string; price?: number }) {
  const targets = useTargets(symbol)
  const ratings = useRatings(symbol)
  if (targets.isLoading || ratings.isLoading) return <div className="bg-soft h-44 animate-pulse rounded-md" role="status" aria-label="Loading analyst data" />
  if (!targets.data && !ratings.data) return <Notice>{(targets.error ?? ratings.error)?.message ?? "No analysts follow this one."}</Notice>
  const t = targets.data
  return (
    <div className="grid gap-6">
      {t && price ? (
        <div>
          <p className="text-sm">
            <span className="text-2xl font-semibold tracking-tight">{money(t.mean)}</span> average target, <Change value={t.mean / price - 1} /> from today
          </p>
          <TargetRange low={t.low} mean={t.mean} high={t.high} price={price} />
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">{targets.error?.message ?? "No price targets for this one."}</p>
      )}
      {ratings.data && <RatingBar ratings={ratings.data} />}
    </div>
  )
}

function TargetRange({ low, mean, high, price }: { low: number; mean: number; high: number; price: number }) {
  const min = Math.min(low, price)
  const span = Math.max(high, price) - min || 1
  const at = (v: number) => ((v - min) / span) * 100
  // A label near an edge leans inwards, so it never leaves the box.
  const lean = (p: number) => ({ left: `${p}%`, transform: `translateX(-${p}%)` })
  return (
    <div className="relative mt-3 h-16" role="img" aria-label={`Targets from ${money(low)} to ${money(high)}, average ${money(mean)}, price now ${money(price)}`}>
      <span className="text-muted-foreground absolute top-0 text-xs whitespace-nowrap" style={lean(at(price))}>
        Now {money(price)}
      </span>
      <span className="bg-soft absolute inset-x-0 top-7 h-2 rounded-full" />
      <span className="bg-input absolute top-7 h-2 rounded-full" style={{ left: `${at(low)}%`, width: `${at(high) - at(low)}%` }} />
      <span className="bg-foreground absolute top-5 h-6 w-0.5 rounded-full" style={{ left: `${at(price)}%` }} />
      <span className={`border-card absolute top-[1.625rem] size-3.5 -translate-x-1/2 rounded-full border-2 ${mean >= price ? "bg-up" : "bg-down"}`} style={{ left: `${at(mean)}%` }} />
      <span className="text-muted-foreground absolute bottom-0 left-0 text-xs">Low {money(low)}</span>
      <span className="text-muted-foreground absolute right-0 bottom-0 text-xs">High {money(high)}</span>
    </div>
  )
}

function RatingBar({ ratings }: { ratings: Ratings }) {
  const total = GRADES.reduce((a, g) => a + ratings[g.key], 0)
  if (!total) return null
  return (
    <div>
      <p className="mb-2 text-sm">
        {ratings.strongBuy + ratings.buy} of {total} analysts say buy
      </p>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
        {GRADES.map((g) => ratings[g.key] > 0 && <span key={g.key} className={g.className} style={{ flexGrow: ratings[g.key] }} />)}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {GRADES.map((g) => (
          <li key={g.key} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-[3px] ${g.className}`} /> {g.name} <span className="font-medium">{ratings[g.key]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
