import { useMemo, useState } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { Link } from "react-router"
import { toast } from "sonner"
import { Notice, Problem } from "@/components/box"
import { Change } from "@/components/change"
import { PeriodPicker } from "@/components/period-picker"
import { PriceChart } from "@/components/price-chart"
import { SymbolSearch } from "@/components/symbol-search"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { bigMoney, money, percent, PERIOD_WORDS, signedMoney } from "@/lib/format"
import { periodReturn } from "@/lib/indicators"
import { useRows } from "@/lib/market"
import { removeHolding, saveHolding, update, usePrefs } from "@/lib/store"
import type { Bar, Holding } from "@/lib/types"
import { NAMES } from "@/lib/universe"
import { cn } from "@/lib/utils"

export default function PortfolioPage() {
  const { holdings, cash, period, samplePortfolio } = usePrefs()
  const rows = useRows(holdings.map((h) => h.symbol), true)
  const [editing, setEditing] = useState<Holding | "new" | null>(null)
  const [cashOpen, setCashOpen] = useState(false)

  const list = holdings
    .map((h, i) => {
      const price = rows[i].quote?.price ?? null
      return { ...h, name: NAMES.get(h.symbol) ?? h.symbol, price, value: price === null ? null : price * h.shares, gain: price === null ? null : price / h.cost - 1 }
    })
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
  const priced = list.every((h) => h.value !== null)
  const invested = list.reduce((a, h) => a + (h.value ?? 0), 0)
  const paid = list.reduce((a, h) => a + h.cost * h.shares, 0)
  const total = invested + cash

  // What today's holdings and cash were worth on each past day.
  const histories = rows.map((r) => r.bars)
  const past = useMemo<Bar[]>(() => {
    if (!holdings.length || histories.some((b) => !b?.length)) return []
    const maps = histories.map((b) => new Map(b!.map((x) => [x.time, x.close])))
    return histories[0]!.flatMap(({ time }) => {
      let v = cash
      for (const [i, h] of holdings.entries()) {
        const close = maps[i].get(time)
        if (close === undefined) return []
        v += close * h.shares
      }
      return [{ time, open: v, high: v, low: v, close: v, volume: 0 }]
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [holdings, cash, ...histories])
  const change = past.length ? periodReturn(past, period, priced ? total : undefined) : null

  return (
    <div className="grid gap-4 p-4 pb-10 sm:gap-6 sm:p-6 sm:pb-10">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="max-w-3xl text-xl leading-snug font-semibold tracking-tight text-pretty sm:text-2xl">
          {priced && list.length > 0 ? (
            <>
              This portfolio is worth {bigMoney(total)}
              {change !== null && `, ${change >= 0 ? "up" : "down"} ${percent(Math.abs(change)).replace("+", "")} ${PERIOD_WORDS[period]}`}.
              {paid > 0 && (
                <span className="text-muted-foreground font-medium">
                  {" "}
                  That is {bigMoney(invested)} in shares, which cost {bigMoney(paid)}{cash > 0 && `, and ${bigMoney(cash)} in cash`}.
                </span>
              )}
            </>
          ) : (
            "Portfolio"
          )}
        </h1>
        <div className="flex flex-wrap gap-2">
          <PeriodPicker />
          <Button onClick={() => setEditing("new")}>
            <Plus /> Add holding
          </Button>
        </div>
      </div>

      <Problem rows={rows} />

      {past.length > 1 && (
        <section className="bg-card flex h-80 min-w-0 flex-col rounded-lg border p-4 sm:p-5">
          <h2 className="mb-1 text-base font-semibold">What these holdings were worth</h2>
          <PriceChart bars={past} period={period} studies={NONE} candles={false} plain={bigMoney} />
        </section>
      )}

      <div className="bg-card rounded-lg border">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="text-muted-foreground border-b">
            <tr className="h-11">
              <th scope="col" className="pl-4 font-medium sm:pl-5">
                Holding
              </th>
              <th scope="col" className="hidden w-24 px-3 text-right font-medium md:table-cell">
                Shares
              </th>
              <th scope="col" className="hidden w-28 px-3 text-right font-medium lg:table-cell">
                Paid each
              </th>
              <th scope="col" className="hidden w-28 px-3 text-right font-medium lg:table-cell">
                Price now
              </th>
              <th scope="col" className="w-26 px-3 text-right font-medium sm:w-32">
                Value
              </th>
              <th scope="col" className="w-22 px-3 text-right font-medium sm:w-52">
                Gain
              </th>
              <th scope="col" className="hidden w-60 px-3 font-medium xl:table-cell">
                Share of the total
              </th>
              <th scope="col" className="w-12 sm:w-24">
                <span className="sr-only">Change</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {list.map((h) => (
              <tr key={h.symbol} className="hover:bg-soft relative h-13">
                <td className="truncate pl-4 sm:pl-5">
                  <Link to={`/symbol/${encodeURIComponent(h.symbol)}`} title={h.name} className="after:absolute after:inset-0">
                    <span className="font-semibold">{h.name}</span> <span className="text-muted-foreground hidden sm:inline">{h.symbol}</span>
                  </Link>
                </td>
                <td className="hidden px-3 text-right md:table-cell">{h.shares.toLocaleString("en-US", { maximumFractionDigits: 4 })}</td>
                <td className="hidden px-3 text-right lg:table-cell">{money(h.cost)}</td>
                <td className="hidden px-3 text-right lg:table-cell">{h.price === null ? "–" : money(h.price)}</td>
                <td className="px-3 text-right font-medium">{h.value === null ? "–" : money(h.value)}</td>
                <td className="px-3 text-right">
                  {h.value !== null && <span className="text-muted-foreground hidden sm:inline">{signedMoney(h.value - h.cost * h.shares)} </span>}
                  <Change value={h.gain} />
                </td>
                <td className="hidden px-3 xl:table-cell">
                  {priced && <Share part={h.value ?? 0} total={total} />}
                </td>
                <td className="pr-1 text-right sm:pr-3">
                  <span className="relative z-10 inline-flex">
                    <Button variant="ghost" size="icon" className="text-muted-foreground" onClick={() => setEditing({ symbol: h.symbol, shares: h.shares, cost: h.cost })} aria-label={`Edit ${h.name}`}>
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hidden sm:inline-flex"
                      aria-label={`Remove ${h.name}`}
                      onClick={() => remove(h.symbol, h.name, holdings, samplePortfolio)}
                    >
                      <Trash2 />
                    </Button>
                  </span>
                </td>
              </tr>
            ))}
            <tr className="h-13">
              <td className="pl-4 font-semibold sm:pl-5">Cash</td>
              <td className="hidden md:table-cell" />
              <td className="hidden lg:table-cell" />
              <td className="hidden lg:table-cell" />
              <td className="px-3 text-right font-medium">{money(cash)}</td>
              <td />
              <td className="hidden px-3 xl:table-cell">
                {priced && <Share part={cash} total={total} />}
              </td>
              <td className="pr-1 text-right sm:pr-3">
                <Button variant="ghost" size="icon" className="text-muted-foreground sm:mr-9" onClick={() => setCashOpen(true)} aria-label="Edit cash">
                  <Pencil />
                </Button>
              </td>
            </tr>
          </tbody>
        </table>
        {list.length === 0 && <Notice>No holdings yet. Add the first one to see its value over time.</Notice>}
      </div>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-sm" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{editing === "new" || !editing ? "Add a holding" : `Edit ${NAMES.get(editing.symbol) ?? editing.symbol}`}</DialogTitle>
          </DialogHeader>
          {editing && (
            <HoldingForm
              holding={editing === "new" ? undefined : editing}
              taken={holdings.map((h) => h.symbol)}
              onSave={(h) => {
                saveHolding(h)
                setEditing(null)
              }}
              onRemove={(h) => {
                remove(h.symbol, NAMES.get(h.symbol) ?? h.symbol, holdings, samplePortfolio)
                setEditing(null)
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={cashOpen} onOpenChange={setCashOpen}>
        <DialogContent className="sm:max-w-xs" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Cash</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              update({ cash: Math.max(0, Number(new FormData(e.currentTarget).get("cash")) || 0), samplePortfolio: false })
              setCashOpen(false)
            }}
          >
            <div className="grid gap-1.5">
              <Label htmlFor="cash">Amount in dollars</Label>
              <Input id="cash" name="cash" type="number" min="0" step="0.01" inputMode="decimal" defaultValue={cash} />
            </div>
            <Button type="submit">Save</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

const NONE: never[] = []

function remove(symbol: string, name: string, before: Holding[], sample: boolean) {
  removeHolding(symbol)
  toast(`${name} removed`, { action: { label: "Undo", onClick: () => update({ holdings: before, samplePortfolio: sample }) } })
}

function Share({ part, total }: { part: number; total: number }) {
  const p = total ? part / total : 0
  return (
    <span className="flex items-center gap-3">
      <span className="bg-soft h-2 flex-1 overflow-hidden rounded-full">
        <span className="bg-foreground block h-full rounded-full" style={{ width: `${p * 100}%` }} />
      </span>
      <span className="w-10 text-right">{Math.round(p * 100)}%</span>
    </span>
  )
}

function HoldingForm({ holding, taken, onSave, onRemove }: { holding?: Holding; taken: string[]; onSave: (h: Holding) => void; onRemove: (h: Holding) => void }) {
  const [symbol, setSymbol] = useState(holding?.symbol ?? "")
  const [shares, setShares] = useState(holding ? String(holding.shares) : "")
  const [cost, setCost] = useState(holding ? String(holding.cost) : "")
  const have = !holding && taken.includes(symbol)
  const valid = symbol && Number(shares) > 0 && Number(cost) > 0 && !have
  if (!symbol)
    return (
      <div className="-mx-6 -mb-6 border-t">
        <SymbolSearch onPick={(m) => setSymbol(m.symbol)} />
      </div>
    )
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) onSave({ symbol, shares: Number(shares), cost: Number(cost) })
      }}
    >
      {!holding && (
        <p className="flex items-center justify-between gap-3 text-sm">
          <span className="truncate">
            <span className="font-semibold">{symbol}</span> {NAMES.get(symbol)}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={() => setSymbol("")}>
            Change
          </Button>
        </p>
      )}
      {have && (
        <p role="alert" className="text-down text-sm">
          You already hold {symbol}. Edit it in the list instead.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="shares">Shares</Label>
          <Input id="shares" type="number" min="0" step="any" inputMode="decimal" value={shares} onChange={(e) => setShares(e.target.value)} autoFocus />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="cost">Paid each, in dollars</Label>
          <Input id="cost" type="number" min="0" step="any" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />
        </div>
      </div>
      <div className={cn("grid gap-2", holding && "grid-cols-2")}>
        {holding && (
          <Button type="button" variant="outline" onClick={() => onRemove(holding)}>
            Remove
          </Button>
        )}
        <Button type="submit" disabled={!valid}>
          Save
        </Button>
      </div>
    </form>
  )
}
