import { useEffect, useRef, useState } from "react"
import { format, parseISO } from "date-fns"
import { AreaSeries, CandlestickSeries, createChart, createTextWatermark, HistogramSeries, LineSeries, LineStyle, type IChartApi, type ISeriesApi, type SeriesType } from "lightweight-charts"
import { money, percent } from "@/lib/format"
import { bollinger, macd, rsi, sma, startIndex, type Line } from "@/lib/indicators"
import { useTheme } from "@/lib/theme"
import type { Bar, Period } from "@/lib/types"

export type Study = "sma50" | "sma200" | "bands" | "rsi" | "macd"
/** The chart library draws on a canvas, so it needs plain colours instead of the page's variables. */
const PALETTE = {
  light: { text: "#5c636e", grid: "#eceef1", up: "#1f8a57", down: "#cf3f3a", main: "#1a1d21", a: "#2563c9", b: "#b45309", band: "#8a919d" },
  dark: { text: "#a3a9b3", grid: "#23262c", up: "#4cc38a", down: "#ee746c", main: "#eceef1", a: "#78a9f7", b: "#f0a949", band: "#7d8490" },
}

type Props = { bars: Bar[]; period: Period; studies: Study[]; candles: boolean; plain?: (value: number) => string }

/** Price with optional averages and bands, and RSI and MACD in their own strips underneath. */
export function PriceChart({ bars, period, studies, candles, plain }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const chart = useRef<IChartApi>(null)
  const theme = useTheme()
  const [at, setAt] = useState<number | null>(null)
  const key = studies.join()

  useEffect(() => {
    const c = PALETTE[theme]
    const api = createChart(box.current!, {
      autoSize: true,
      layout: { background: { color: "transparent" }, textColor: c.text, fontFamily: '"Hanken Grotesk Variable", sans-serif', fontSize: 12, panes: { separatorColor: c.grid, enableResize: false }, attributionLogo: false },
      grid: { vertLines: { visible: false }, horzLines: { color: c.grid } },
      rightPriceScale: { borderVisible: false, entireTextOnly: true },
      timeScale: { borderVisible: false, fixLeftEdge: true, fixRightEdge: true },
      crosshair: { vertLine: { labelVisible: false, color: c.band, style: LineStyle.Solid }, horzLine: { color: c.band } },
      handleScroll: { vertTouchDrag: false },
      // The page scrolls with the wheel. Zooming the chart is what the period buttons are for.
      handleScale: { mouseWheel: false },
    })
    chart.current = api
    // Set on each series, because a chart-wide format would put dollar signs on the RSI strip too.
    const priceFormat = { type: "custom" as const, formatter: plain ?? money, minMove: 0.001 }
    const closes = bars.map((b) => b.close)
    const line = (values: Line) => bars.flatMap((b, i) => (values[i] === null ? [] : [{ time: b.time, value: values[i]! }]))
    const quiet = { priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false } as const
    const on = (s: Study) => key.split(",").includes(s)

    let main: ISeriesApi<SeriesType>
    if (candles) {
      main = api.addSeries(CandlestickSeries, { upColor: c.up, wickUpColor: c.up, downColor: c.down, wickDownColor: c.down, borderVisible: false, priceLineVisible: false, lastValueVisible: false, priceFormat })
      main.setData(bars.map(({ time, open, high, low, close }) => ({ time, open, high, low, close })))
    } else {
      main = api.addSeries(AreaSeries, { lineColor: c.main, lineWidth: 2, topColor: `${c.main}1f`, bottomColor: `${c.main}00`, priceLineVisible: false, lastValueVisible: false, priceFormat })
      main.setData(bars.map((b) => ({ time: b.time, value: b.close })))
    }
    main.priceScale().applyOptions({ scaleMargins: { top: 0.08, bottom: 0.06 } })
    if (on("sma50")) api.addSeries(LineSeries, { color: c.a, lineWidth: 2, ...quiet }).setData(line(sma(closes, 50)))
    if (on("sma200")) api.addSeries(LineSeries, { color: c.b, lineWidth: 2, ...quiet }).setData(line(sma(closes, 200)))
    if (on("bands")) {
      const { upper, lower } = bollinger(closes)
      for (const v of [upper, lower]) api.addSeries(LineSeries, { color: c.band, lineWidth: 1, lineStyle: LineStyle.Dashed, ...quiet }).setData(line(v))
    }
    const strips: string[] = []
    let pane = 1
    if (on("rsi")) {
      strips.push("RSI")
      const s = api.addSeries(LineSeries, { color: c.main, lineWidth: 1, ...quiet, priceFormat: { type: "custom", formatter: (v: number) => ([30, 70].includes(Math.round(v)) ? v.toFixed(0) : ""), minMove: 1 } }, pane++)
      s.setData(line(rsi(closes)))
      for (const price of [30, 70]) s.createPriceLine({ price, color: c.band, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: "" })
      s.priceScale().applyOptions({ scaleMargins: { top: 0.26, bottom: 0.02 } })
      s.applyOptions({ autoscaleInfoProvider: () => ({ priceRange: { minValue: 15, maxValue: 85 } }) })
    }
    if (on("macd")) {
      strips.push("MACD")
      const m = macd(closes)
      const form = { priceFormat: { type: "custom" as const, formatter: (v: number) => v.toFixed(1) } }
      const p = pane++
      api.addSeries(HistogramSeries, { ...quiet, ...form }, p).setData(bars.flatMap((b, i) => (m.gap[i] === null ? [] : [{ time: b.time, value: m.gap[i]!, color: m.gap[i]! >= 0 ? `${c.up}99` : `${c.down}99` }])))
      const s = api.addSeries(LineSeries, { color: c.a, lineWidth: 1, ...quiet, ...form }, p)
      s.setData(line(m.line))
      s.priceScale().applyOptions({ scaleMargins: { top: 0.28, bottom: 0.04 } })
      api.addSeries(LineSeries, { color: c.b, lineWidth: 1, ...quiet, ...form }, p).setData(line(m.signal))
    }
    api.panes().forEach((p, i) => p.setStretchFactor(i ? 1 : 4))
    strips.forEach((text, i) => createTextWatermark(api.panes()[i + 1], { horzAlign: "left", vertAlign: "top", lines: [{ text, color: c.text, fontSize: 12, fontFamily: '"Hanken Grotesk Variable", sans-serif' }] }))
    const index = new Map(bars.map((b, i) => [b.time, i]))
    api.subscribeCrosshairMove((e) => setAt(e.time ? (index.get(String(e.time)) ?? null) : null))
    return () => {
      chart.current = null
      api.remove()
    }
  }, [bars, key, candles, theme, plain])

  useEffect(() => {
    const from = Math.max(0, startIndex(bars, period === "1D" || period === "1W" ? "1M" : period))
    chart.current?.timeScale().setVisibleLogicalRange({ from, to: bars.length - 1 })
  }, [bars, period, key, candles, theme, plain])

  const i = at ?? bars.length - 1
  const b = bars[i]
  if (!b) return null
  const write = plain ?? money
  const closes = bars.map((x) => x.close)
  const c = PALETTE[theme]
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <p className="text-muted-foreground flex min-h-5 flex-wrap gap-x-4 text-sm">
        <span>{format(parseISO(b.time), "EEE d MMM yyyy")}</span>
        {candles && (
          <span className="hidden sm:inline">
            Open {write(b.open)}, high {write(b.high)}, low {write(b.low)}
          </span>
        )}
        <span className="text-foreground font-medium">
          {write(b.close)} {i > 0 && <span className="text-muted-foreground font-normal">{percent(b.close / bars[i - 1].close - 1)} that day</span>}
        </span>
        {studies.includes("sma50") && <Key color={c.a} name="50-day average" value={sma(closes, 50)[i]} write={write} />}
        {studies.includes("sma200") && <Key color={c.b} name="200-day average" value={sma(closes, 200)[i]} write={write} />}
      </p>
      <div ref={box} className="min-h-0 flex-1" role="img" aria-label={`Price chart from ${format(parseISO(bars[Math.max(0, startIndex(bars, period))].time), "d MMMM yyyy")} to ${format(parseISO(bars.at(-1)!.time), "d MMMM yyyy")}`} />
      <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer" className="text-muted-foreground self-start text-xs underline-offset-4 hover:underline">
        Chart by TradingView Lightweight Charts™, © TradingView, Inc.
      </a>
    </div>
  )
}

function Key({ color, name, value, write }: { color: string; name: string; value: number | null; write: (n: number) => string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-0.5 w-4 rounded-full" style={{ background: color }} />
      {name} {value !== null && write(value)}
    </span>
  )
}
