import { useState } from "react"
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react"
import { Link } from "react-router"
import { toast } from "sonner"
import { Notice, Problem } from "@/components/box"
import { Change } from "@/components/change"
import { PeriodPicker } from "@/components/period-picker"
import { Spark } from "@/components/spark"
import { Button } from "@/components/ui/button"
import { money, PERIOD_WORDS } from "@/lib/format"
import { rsi } from "@/lib/indicators"
import { changeOf, useRows, type Row } from "@/lib/market"
import { unwatch, update, usePrefs } from "@/lib/store"
import { NAMES } from "@/lib/universe"
import { cn } from "@/lib/utils"

type Column = "name" | "price" | "day" | "period" | "rsi" | "range"

const year = (r: Row) => {
  const bars = r.bars?.slice(-252)
  if (!bars || bars.length < 60 || !r.quote) return null
  const low = Math.min(...bars.map((b) => b.low))
  const high = Math.max(...bars.map((b) => b.high))
  return { low, high, at: Math.min(1, Math.max(0, (r.quote.price - low) / (high - low || 1))) }
}

export function WatchlistPage({ onAdd }: { onAdd: () => void }) {
  const { watchlist, period } = usePrefs()
  const rows = useRows(watchlist, true)
  const [sort, setSort] = useState<{ by: Column; down: boolean } | null>(null)

  const data = rows.map((row) => ({
    row,
    name: NAMES.get(row.symbol) ?? row.symbol,
    price: row.quote?.price ?? null,
    day: changeOf(row, "1D"),
    period: changeOf(row, period),
    rsi: row.bars ? (rsi(row.bars.map((b) => b.close)).at(-1) ?? null) : null,
    year: year(row),
  }))
  if (sort) {
    const value = (d: (typeof data)[number]) => (sort.by === "range" ? (d.year?.at ?? null) : d[sort.by])
    data.sort((a, b) => {
      const [x, y] = [value(a), value(b)]
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1
      const order = typeof x === "string" ? x.localeCompare(y as string) : x - (y as number)
      return sort.down ? -order : order
    })
  }

  const head = (by: Column, text: string, className?: string) => (
    <th scope="col" className={cn("h-11 px-3 font-medium", className)} aria-sort={sort?.by === by ? (sort.down ? "descending" : "ascending") : undefined}>
      <button type="button" onClick={() => setSort(sort?.by === by ? (sort.down === (by !== "name") ? { by, down: !sort.down } : null) : { by, down: by !== "name" })} className="text-muted-foreground hover:text-foreground inline-flex h-11 items-center gap-1 whitespace-nowrap">
        {text}
        {sort?.by === by && (sort.down ? <ArrowDown className="size-3.5" /> : <ArrowUp className="size-3.5" />)}
      </button>
    </th>
  )

  return (
    <div className="grid gap-4 p-4 pb-10 sm:gap-6 sm:p-6 sm:pb-10">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="mr-auto text-xl font-semibold tracking-tight sm:text-2xl">Watchlist</h1>
        <PeriodPicker />
        <Button onClick={onAdd}>
          <Plus /> Add
        </Button>
      </div>
      <Problem rows={rows} />
      {watchlist.length === 0 ? (
        <Notice>Nothing here yet. Find a company or fund, open it, then add it to your watchlist.</Notice>
      ) : (
        <div className="bg-card rounded-lg border">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="border-b">
              <tr>
                {head("name", "Name", "pl-4 sm:pl-5")}
                {head("price", "Price", "w-26 text-right sm:w-30")}
                {head("day", "Today", "hidden w-24 text-right sm:table-cell")}
                {period !== "1D" ? head("period", period, "w-22 text-right sm:w-24") : head("day", "Today", "w-22 text-right sm:hidden")}
                <th scope="col" className="text-muted-foreground hidden w-[20%] pl-8 font-medium lg:table-cell">
                  Trend
                </th>
                {head("range", "52-week range", "hidden w-[22%] lg:table-cell")}
                {head("rsi", "RSI", "hidden w-20 text-right md:table-cell")}
                <th scope="col" className="w-11 sm:w-14">
                  <span className="sr-only">Remove</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.map(({ row, name, price, day, period: change, rsi: r, year: y }) => (
                <tr key={row.symbol} className="hover:bg-soft relative h-13">
                  <td className="truncate pl-4 sm:pl-5">
                    <Link to={`/symbol/${encodeURIComponent(row.symbol)}`} title={name} className="after:absolute after:inset-0">
                      <span className="font-semibold">{name}</span> <span className="text-muted-foreground hidden sm:inline">{row.symbol}</span>
                    </Link>
                  </td>
                  <td className="px-3 text-right">{price === null ? (row.failed ? "No price" : "–") : money(price)}</td>
                  <td className="hidden px-3 text-right sm:table-cell">
                    <Change value={day} />
                  </td>
                  <td className={cn("px-3 text-right", period === "1D" && "sm:hidden")}>
                    <Change value={change} />
                  </td>
                  <td className="hidden pl-8 lg:table-cell">
                    <Spark bars={row.bars} period={period} className="w-full" />
                  </td>
                  <td className="hidden px-3 lg:table-cell">
                    {y && (
                      <span className="flex items-center gap-2 text-xs" title={`Between ${money(y.low)} and ${money(y.high)}`}>
                        <span className="text-muted-foreground w-12 text-right">{Math.round(y.low)}</span>
                        <span className="bg-border relative h-1 flex-1 rounded-full">
                          <span className="bg-foreground absolute top-1/2 size-2 -translate-1/2 rounded-full" style={{ left: `${y.at * 100}%` }} />
                        </span>
                        <span className="text-muted-foreground w-12">{Math.round(y.high)}</span>
                      </span>
                    )}
                  </td>
                  <td className="hidden px-3 text-right md:table-cell" title={r === null ? undefined : r >= 70 ? "Over 70, bought heavily of late" : r <= 30 ? "Under 30, sold heavily of late" : "Between 30 and 70, neither extreme"}>
                    <span className={cn(r !== null && (r >= 70 || r <= 30) && "font-semibold")}>{r === null ? "–" : r.toFixed(0)}</span>
                  </td>
                  <td className="text-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground relative z-10"
                      aria-label={`Remove ${name}`}
                      onClick={() => {
                        const before = watchlist
                        unwatch(row.symbol)
                        toast(`${name} removed`, { action: { label: "Undo", onClick: () => update({ watchlist: before }) } })
                      }}
                    >
                      <X />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="sr-only">Changes shown {PERIOD_WORDS[period]}.</p>
    </div>
  )
}
