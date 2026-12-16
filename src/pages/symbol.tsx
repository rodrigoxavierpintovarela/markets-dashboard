import { useMemo, useState } from "react"
import { ChevronDown, ChevronLeft, Star, X } from "lucide-react"
import { useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { Analysts } from "@/components/analysts"
import { Box, Notice } from "@/components/box"
import { Change } from "@/components/change"
import { PeriodPicker } from "@/components/period-picker"
import { PriceChart, type Study } from "@/components/price-chart"
import { Stories } from "@/components/stories"
import { PickDialog } from "@/components/symbol-search"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { money, PERIOD_WORDS } from "@/lib/format"
import { readings } from "@/lib/indicators"
import { hasHistory, isLive } from "@/lib/live"
import { changeOf, useHistory, useNews, useQuote } from "@/lib/market"
import { unwatch, usePrefs, watch } from "@/lib/store"
import type { Bar } from "@/lib/types"
import { isFund, NAMES } from "@/lib/universe"
import { cn } from "@/lib/utils"

const STUDIES: { id: Study; name: string }[] = [
  { id: "sma50", name: "50-day average" },
  { id: "sma200", name: "200-day average" },
  { id: "bands", name: "Bollinger bands" },
  { id: "rsi", name: "RSI" },
  { id: "macd", name: "MACD" },
]
const ratioText = (v: number) => v.toFixed(v < 10 ? 3 : 1)

export default function SymbolPage() {
  const { symbol = "" } = useParams()
  if (!isLive && !NAMES.has(symbol))
    return (
      <div className="p-4 sm:p-6">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{symbol}</h1>
        <Notice>{symbol} is not in the sample data. Search finds everything that is.</Notice>
      </div>
    )
  return <SymbolView key={symbol} symbol={symbol} />
}

function SymbolView({ symbol }: { symbol: string }) {
  const navigate = useNavigate()
  const name = NAMES.get(symbol) ?? symbol
  const { period, watchlist } = usePrefs()
  const quote = useQuote(symbol)
  const history = useHistory(symbol)
  const [studies, setStudies] = useState<Study[]>(["sma50", "rsi"])
  const [kind, setKind] = useState("line")
  const [against, setAgainst] = useState<string | null>(null)
  const [picking, setPicking] = useState(false)
  const other = useHistory(against ?? "", !!against)
  const watched = watchlist.includes(symbol)

  const ratio = useMemo<Bar[] | null>(() => {
    if (!against || !history.data || !other.data) return null
    const by = new Map(other.data.map((b) => [b.time, b.close]))
    return history.data.flatMap((b) => {
      const o = by.get(b.time)
      if (!o) return []
      const v = b.close / o
      return [{ time: b.time, open: v, high: v, low: v, close: v, volume: 0 }]
    })
  }, [against, history.data, other.data])

  const bars = ratio ?? history.data
  const row = { symbol, quote: quote.data, bars: history.data, failed: quote.isError }

  return (
    <div className="grid gap-4 p-4 pb-10 sm:gap-6 sm:p-6 sm:pb-10">
      <div className="flex items-start justify-between gap-x-4 sm:items-end">
        <div>
          <Button variant="ghost" size="sm" className="text-muted-foreground -mt-2 -ml-2.5" onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/"))}>
            <ChevronLeft /> Back
          </Button>
          <h1 className="flex flex-wrap items-baseline gap-x-3 text-xl font-semibold tracking-tight sm:text-2xl">
            {name} <span className="text-muted-foreground text-base font-medium">{symbol}</span>
          </h1>
          {quote.data ? (
            <p className="mt-1 flex flex-wrap items-baseline gap-x-4 text-sm">
              <span className="text-2xl font-semibold tracking-tight sm:text-3xl">{money(quote.data.price)}</span>
              <span>
                <Change value={changeOf(row, "1D")} /> today
              </span>
              {period !== "1D" && (
                <span>
                  <Change value={changeOf(row, period)} /> {PERIOD_WORDS[period]}
                </span>
              )}
            </p>
          ) : (
            <p className="text-muted-foreground mt-2 text-sm">{quote.error?.message ?? "Getting the price"}</p>
          )}
        </div>
        <Button
          variant="outline"
          aria-pressed={watched}
          aria-label={watched ? `Watching ${name}` : `Add to watchlist: ${name}`}
          onClick={() => {
            if (watched) unwatch(symbol)
            else watch(symbol)
            toast(watched ? `${name} removed from your watchlist` : `${name} added to your watchlist`)
          }}
        >
          <Star className={cn(watched && "fill-current")} /> <span className="hidden sm:inline">{watched ? "Watching" : "Add to watchlist"}</span>
        </Button>
      </div>

      <section className="bg-card flex h-[34rem] min-w-0 flex-col gap-3 rounded-lg border p-4 sm:p-5" aria-label="Price chart">
        <div className="flex flex-wrap items-center gap-2">
          <PeriodPicker from="1M" />
            {against ? (
              <Button variant="secondary" onClick={() => setAgainst(null)} aria-label={`Stop dividing by ${against}`}>
                {symbol} ÷ {against} <X />
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setPicking(true)}>
                  Compare
                </Button>
                <ToggleGroup type="single" variant="outline" value={kind} onValueChange={(k) => k && setKind(k)} aria-label="Chart type" className="md:ml-auto">
                  <ToggleGroupItem value="line">Line</ToggleGroupItem>
                  <ToggleGroupItem value="candles">Candles</ToggleGroupItem>
                </ToggleGroup>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">
                      Indicators <span className="text-muted-foreground font-normal">{studies.length}</span> <ChevronDown />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {STUDIES.map((s) => (
                      <DropdownMenuCheckboxItem
                        key={s.id}
                        checked={studies.includes(s.id)}
                        onSelect={(e) => e.preventDefault()}
                        onCheckedChange={(on) => setStudies(on ? [...studies, s.id] : studies.filter((x) => x !== s.id))}
                      >
                        {s.name}
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
        </div>
        {against && (
          <p className="text-muted-foreground text-sm">
            The price of {name} divided by the price of {NAMES.get(against) ?? against}. When the line rises, {name} is doing better.
          </p>
        )}
        {bars?.length ? (
          <PriceChart key={symbol} bars={bars} period={period} studies={ratio ? [] : studies} candles={!ratio && kind === "candles"} plain={ratio ? ratioText : undefined} />
        ) : history.isLoading ? (
          <div className="bg-soft flex-1 animate-pulse rounded-md" role="status" aria-label="Loading the price history" />
        ) : (
          <Notice>{isLive && !hasHistory ? "The chart needs an Alpha Vantage key. The README explains how to add one." : (history.error?.message ?? "No price history for this one.")}</Notice>
        )}
      </section>

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
        <Box title="What the indicators say">
          {history.data?.length ? (
            <ul className="divide-y">
              {readings(history.data, money).map((r) => (
                <li key={r.name} className="grid grid-cols-2 gap-x-4 py-2.5 text-sm sm:grid-cols-[8.5rem_11rem_1fr]">
                  <span className="text-muted-foreground">{r.name}</span>
                  <span className="text-right font-medium sm:text-left">{r.value}</span>
                  <span className={cn("col-span-2 sm:col-span-1", r.tone === "up" && "text-up", r.tone === "down" && "text-down")}>{r.meaning}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Notice>These are worked out from the price history.</Notice>
          )}
        </Box>
        {!isFund(symbol) && (
          <Box title="What analysts expect">
            <Analysts symbol={symbol} price={quote.data?.price} />
          </Box>
        )}
        <SymbolNews symbol={symbol} />
      </div>
      <PickDialog title={`Compare ${symbol} with`} open={picking} onOpenChange={setPicking} skip={symbol} onPick={(m) => setAgainst(m.symbol)} />
    </div>
  )
}

function SymbolNews({ symbol }: { symbol: string }) {
  const { stories, loading, error } = useNews([symbol])
  return (
    <Box title="News" className="overflow-hidden xl:col-span-2">
      {stories.length ? <div className="-mx-4 -mb-4 sm:-mx-5 sm:-mb-5"><Stories stories={stories.slice(0, 8)} /></div> : <Notice>{loading ? "Getting the news" : (error?.message ?? "No news in the last two weeks.")}</Notice>}
    </Box>
  )
}
