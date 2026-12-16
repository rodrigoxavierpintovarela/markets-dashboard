import { lazy, Suspense, useMemo, useState } from "react"
import { ChevronDown } from "lucide-react"
import { Link } from "react-router"
import { Box, Notice, Problem, SampleTag } from "@/components/box"
import { Change } from "@/components/change"
import { ErrorBoundary } from "@/components/error-boundary"
import { PeriodPicker } from "@/components/period-picker"
import { SectorMap } from "@/components/sector-map"
import { Spark } from "@/components/spark"
import { YieldCurve } from "@/components/yield-curve"
import { money, percent, PERIOD_WORDS } from "@/lib/format"
import { changeOf, useRows, type Row } from "@/lib/market"
import { usePrefs } from "@/lib/store"
import type { Period } from "@/lib/types"
import { ASSETS, COUNTRIES, SECTORS, THEMES, type Country } from "@/lib/universe"
import { cn } from "@/lib/utils"

const MarketGlobe = lazy(() => import("@/components/globe"))

const INDEXES = COUNTRIES.map((c) => c.symbol)
const SECTOR_SYMBOLS = SECTORS.map((s) => s.symbol)
const ASSET_SYMBOLS = ASSETS.map((a) => a.symbol)
const THEME_SYMBOLS = [...new Set(THEMES.flatMap((t) => t.symbols))]

export function MarketsPage() {
  const { period } = usePrefs()
  const indexes = useRows(INDEXES)
  const sectors = useRows(SECTOR_SYMBOLS)
  const [selected, setSelected] = useState<string | null>(null)

  const byCountry = new Map(COUNTRIES.map((c, i) => [c.id, changeOf(indexes[i], period)]))
  const bySector = new Map(sectors.map((r) => [r.symbol, changeOf(r, period)]))
  // The globe rebuilds its labels when this changes, so it only changes when a figure does.
  const key = [...byCountry].map(([id, v]) => `${id}:${v?.toFixed(4)}`).join()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const globeChanges = useMemo(() => byCountry, [key])

  return (
    <div className="grid gap-4 p-4 pb-10 sm:gap-6 sm:p-6 sm:pb-10">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <Headline us={byCountry.get("US") ?? null} sectors={bySector} period={period} />
        <PeriodPicker />
      </div>

      <Problem rows={[...indexes, ...sectors]} />

      <section className="bg-card grid overflow-hidden rounded-lg border lg:grid-cols-[1.1fr_1fr]" aria-label="Markets around the world">
        <div className="relative h-80 sm:h-96 lg:h-auto lg:min-h-[25.5rem]">
          <ErrorBoundary fallback={<Notice>This browser cannot draw the 3D globe. The list has the same figures.</Notice>}>
            <Suspense fallback={<div className="grid h-full place-items-center"><span className="bg-soft size-64 animate-pulse rounded-full" /></div>}>
              <MarketGlobe changes={globeChanges} period={period} selected={selected} onSelect={(id) => setSelected((s) => (s === id ? null : id))} />
            </Suspense>
          </ErrorBoundary>
        </div>
        <div className="border-t p-4 sm:p-5 lg:border-t-0 lg:border-l">
          <h2 className="mb-2 text-base font-semibold">Around the world</h2>
          <ul className="divide-y">
            {COUNTRIES.map((c, i) => (
              <CountryRow key={c.id} country={c} row={indexes[i]} period={period} open={selected === c.id} onToggle={() => setSelected(selected === c.id ? null : c.id)} />
            ))}
          </ul>
        </div>
      </section>

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
        <Box title="Sectors" note={<span className="text-muted-foreground text-sm">Size is the share of the S&P 500</span>}>
          <SectorMap changes={bySector} period={period} />
        </Box>
        <Assets period={period} />
      </div>
      <Themes period={period} />
    </div>
  )
}

function Headline({ us, sectors, period }: { us: number | null; sectors: Map<string, number | null>; period: Period }) {
  const ranked = SECTORS.map((s) => ({ name: s.name, change: sectors.get(s.symbol) ?? null })).filter((s) => s.change !== null).sort((a, b) => b.change! - a.change!)
  const [best, worst] = [ranked[0], ranked.at(-1)]
  return (
    <h1 className="max-w-3xl text-xl leading-snug font-semibold tracking-tight text-pretty sm:text-2xl">
      {us === null ? "Markets" : `US shares are ${Math.abs(us) < 0.0005 ? "flat" : `${us > 0 ? "up" : "down"} ${percent(Math.abs(us)).slice(1)}`} ${PERIOD_WORDS[period]}.`}
      {best && worst && ranked.length === SECTORS.length && (
        <span className="text-muted-foreground font-medium">
          {" "}
          {best.name} did best, {worst.name.toLowerCase()} worst.
        </span>
      )}
    </h1>
  )
}

function CountryRow({ country: c, row, period, open, onToggle }: { country: Country; row: Row; period: Period; open: boolean; onToggle: () => void }) {
  const facts = [
    ["Growth", c.economy.growth],
    ["Inflation", c.economy.inflation],
    ["Interest rate", c.economy.rate],
    ["Unemployment", c.economy.unemployment],
  ] as const
  return (
    <li>
      <button type="button" onClick={onToggle} aria-expanded={open} className="hover:bg-soft -mx-2 grid h-11 w-[calc(100%+1rem)] grid-cols-[1fr_4.5rem_1.25rem] items-center gap-3 rounded-md px-2 text-left text-sm sm:grid-cols-[1fr_6rem_4.5rem_1.25rem]">
        <span className="min-w-0 truncate">
          <span className="font-semibold">{c.name}</span> <span className="text-muted-foreground">{c.index}</span>
        </span>
        <Spark bars={row.bars} period={period} className="hidden sm:block" />
        <Change value={changeOf(row, period)} className="text-right" />
        <ChevronDown className={cn("text-muted-foreground size-4 transition-transform duration-200", open && "rotate-180")} />
      </button>
      {open && (
        <div className="animate-in fade-in-0 slide-in-from-top-1 grid gap-4 pt-1 pb-4 duration-200 sm:grid-cols-[1fr_12rem]">
          <YieldCurve yields={c.yields} label="Government bond yields" />
          <dl className="grid content-start gap-1 text-sm">
            {facts.map(([name, v]) => (
              <div key={name} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{name}</dt>
                <dd className="font-medium">{v.toString().replace("-", "−")}%</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center justify-between gap-3 sm:col-span-2">
            <SampleTag />
            <Link to={`/symbol/${c.symbol}`} className="text-sm font-medium underline underline-offset-4">
              Open the {c.index} chart
            </Link>
          </div>
        </div>
      )}
    </li>
  )
}

function Assets({ period }: { period: Period }) {
  const rows = useRows(ASSET_SYMBOLS)
  return (
    <Box title="Asset classes" note={<span className="text-muted-foreground text-sm">Each price is a fund that tracks it</span>}>
      <table className="w-full table-fixed text-sm">
        <colgroup>
          <col />
          <col className="w-20" />
          <col className="hidden w-38 sm:table-column" />
          <col className="w-20" />
        </colgroup>
        <thead className="sr-only">
          <tr>
            <th>Name</th>
            <th>Price</th>
            <th>Trend</th>
            <th>Change</th>
          </tr>
        </thead>
        {["Shares", "Bonds", "Commodities", "Currencies"].map((type) => (
          <tbody key={type}>
            <tr>
              <th scope="rowgroup" className="text-muted-foreground h-9 pt-2 text-left font-medium">
                {type}
              </th>
            </tr>
            {ASSETS.map((a, i) =>
              a.type === type ? (
                <tr key={a.symbol} className="hover:bg-soft relative h-9">
                  <td className="truncate rounded-l-md font-medium">
                    <Link to={`/symbol/${a.symbol}`} title={a.name} className="after:absolute after:inset-0">
                      {a.name}
                    </Link>
                  </td>
                  <td className="w-20 text-right">{rows[i].quote ? money(rows[i].quote!.price) : "–"}</td>
                  <td className="hidden pl-6 sm:table-cell">
                    <Spark bars={rows[i].bars} period={period} className="h-6" />
                  </td>
                  <td className="w-20 rounded-r-md text-right">
                    <Change value={changeOf(rows[i], period)} />
                  </td>
                </tr>
              ) : null,
            )}
          </tbody>
        ))}
      </table>
    </Box>
  )
}

/** Each theme is the plain average of four companies, so its figure can be checked by opening it. */
function Themes({ period }: { period: Period }) {
  const rows = useRows(THEME_SYMBOLS)
  const bySymbol = new Map(rows.map((r) => [r.symbol, r]))
  const list = THEMES.map((t) => {
    const parts = t.symbols.map((s) => ({ symbol: s, change: changeOf(bySymbol.get(s)!, period) }))
    const known = parts.filter((p) => p.change !== null)
    return { ...t, parts, change: known.length === parts.length ? known.reduce((a, p) => a + p.change!, 0) / known.length : null }
  }).sort((a, b) => (b.change ?? -Infinity) - (a.change ?? -Infinity))
  const most = Math.max(...list.map((t) => Math.abs(t.change ?? 0)), 0.001)
  return (
    <Box title="Themes" note={<span className="text-muted-foreground text-sm">Average of four companies each</span>}>
      <ul className="grid gap-x-10 xl:grid-flow-col xl:grid-cols-2 xl:grid-rows-6">
        {list.map((t) => (
          <li key={t.name} className="grid h-11 grid-cols-[8.5rem_1fr_4.5rem] items-center gap-3 text-sm sm:grid-cols-[10.5rem_1fr_4.5rem_11rem]">
            <span className="truncate font-medium" title={t.name}>
              {t.name}
            </span>
            {/* Bars grow right for gains and left for losses, from a shared centre line. */}
            <span className="relative h-4" aria-hidden="true">
              <span className="bg-border absolute inset-y-[-6px] left-1/2 w-px" />
              {t.change !== null && (
                <span
                  className={cn("absolute inset-y-0 transition-[width] duration-300 ease-out", t.change >= 0 ? "bg-up left-1/2 rounded-r-[3px]" : "bg-down right-1/2 rounded-l-[3px]")}
                  style={{ width: `${(Math.abs(t.change) / most) * 50}%` }}
                />
              )}
            </span>
            <Change value={t.change} className="text-right" />
            <span className="hidden justify-end gap-1 text-xs sm:flex">
              {t.parts.map((p) => (
                <Link key={p.symbol} to={`/symbol/${p.symbol}`} title={p.change === null ? p.symbol : `${p.symbol} ${percent(p.change)}`} className="text-muted-foreground hover:text-foreground min-w-6 px-1 py-1 text-center font-medium underline-offset-4 hover:underline">
                  {p.symbol}
                </Link>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </Box>
  )
}
