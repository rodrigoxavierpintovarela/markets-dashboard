import { describe, expect, it } from "vitest"
import { demoHistory, demoNews, demoQuote, demoRatings, demoTargets } from "./demo"
import { ago, percent } from "./format"
import { contrast, heat } from "./heat"
import { bollinger, macd, periodReturn, readings, rsi, sma, startIndex } from "./indicators"
import { parseDaily, safeLink, DataError } from "./live"
import { cleanPrefs } from "./store"
import { treemap } from "./treemap"
import { PERIODS } from "./types"
import { NAMES, SECTORS, THEMES } from "./universe"

const now = new Date(2026, 11, 16, 15, 10)

describe("indicators", () => {
  it("averages the last n values", () => expect(sma([1, 2, 3, 4], 2)).toEqual([null, 1.5, 2.5, 3.5]))
  it("puts Bollinger bands around the average", () => {
    const { upper, lower } = bollinger([1, 3, 1, 3], 2)
    expect(upper.at(-1)).toBeCloseTo(4)
    expect(lower.at(-1)).toBeCloseTo(0)
  })
  it("matches a known RSI series", () => {
    // Wilder's worked example, as published by StockCharts.
    const closes = [44.3389, 44.0902, 44.1497, 43.6124, 44.3278, 44.8264, 45.0955, 45.4245, 45.8433, 46.0826, 45.8931, 46.0328, 45.614, 46.282, 46.282, 46.0028]
    const r = rsi(closes)
    expect(r[13]).toBeNull()
    expect(r[14]).toBeCloseTo(70.53, 1)
    expect(r[15]).toBeCloseTo(66.32, 1)
  })
  it("gives a flat MACD for a flat price", () => {
    const m = macd(Array(60).fill(10))
    expect(m.line.at(-1)).toBeCloseTo(0)
    expect(m.gap.at(-1)).toBeCloseTo(0)
  })
  it("says what each indicator means", () => {
    const list = readings(demoHistory("AAPL", now), String)
    expect(list.map((r) => r.name)).toEqual(["50-day average", "200-day average", "RSI, 14 days", "MACD", "Bollinger bands", "52-week range"])
  })
  it("measures periods from the close before them", () => {
    const bar = (time: string, close: number) => ({ time, open: close, high: close, low: close, close, volume: 1 })
    const bars = [bar("2025-12-31", 80), bar("2026-11-16", 100), bar("2026-12-08", 105), bar("2026-12-15", 108), bar("2026-12-16", 110)]
    expect(periodReturn(bars, "1M")).toBeCloseTo(0.1)
    expect(periodReturn(bars, "YTD")).toBeCloseTo(0.375)
    expect(periodReturn(bars, "1W")).toBeCloseTo(110 / 105 - 1)
    expect(periodReturn(bars, "5Y")).toBeNull()
    expect(startIndex([], "1D")).toBe(-1)
  })
})

describe("sample data", () => {
  it("is the same every time and reaches five years back", () => {
    const bars = demoHistory("NVDA", now)
    expect(bars.at(-1)!.time).toBe("2026-12-16")
    expect(demoHistory("NVDA", new Date(2026, 11, 14)).at(-1)!.close).toBe(bars.at(-3)!.close)
    for (const p of PERIODS) expect(periodReturn(bars, p)).not.toBeNull()
  })
  it("gives every symbol sane prices and daily moves", () => {
    for (const s of [...NAMES.keys(), ...THEMES.flatMap((t) => t.symbols)]) {
      const bars = demoHistory(s, now)
      for (const [i, b] of bars.entries()) {
        expect(b.low).toBeLessThanOrEqual(Math.min(b.open, b.close))
        expect(b.high).toBeGreaterThanOrEqual(Math.max(b.open, b.close))
        if (i) expect(Math.abs(b.close / bars[i - 1].close - 1)).toBeLessThan(0.45)
      }
    }
  })
  it("keeps targets and ratings consistent", () => {
    const t = demoTargets("AAPL")
    expect(t.low).toBeLessThan(t.mean)
    expect(t.mean).toBeLessThan(t.high)
    const r = demoRatings("AAPL")
    expect(r.strongBuy + r.buy + r.hold + r.sell + r.strongSell).toBe(t.analysts)
    expect(demoQuote("AAPL").price).toBeGreaterThan(0)
  })
  it("labels every news item as written from sample prices", () => {
    const news = demoNews(["AAPL", "NVDA", "SPY"])
    expect(news.length).toBeGreaterThan(3)
    for (const s of news) expect(s.source).toBe("Sample")
  })
})

describe("live data", () => {
  it("reads Alpha Vantage days oldest first", () => {
    const day = (c: string) => ({ "1. open": "1", "2. high": "3", "3. low": "0.5", "4. close": c, "5. volume": "10" })
    expect(parseDaily({ "Time Series (Daily)": { "2026-12-16": day("2"), "2026-12-15": day("1.5") } }).map((b) => b.close)).toEqual([1.5, 2])
  })
  it("explains a used-up limit", () => expect(() => parseDaily({ Information: "our standard API rate limit is 25 requests per day" })).toThrow(DataError))
  it("drops links that are not web pages", () => {
    expect(safeLink("javascript:alert(1)")).toBeUndefined()
    expect(safeLink("https://example.com/a")).toBe("https://example.com/a")
  })
})

describe("screen helpers", () => {
  it("writes percentages with a sign", () => {
    expect(percent(0.0312)).toBe("+3.12%")
    expect(percent(-0.123)).toBe("−12.3%")
    expect(percent(0.00001)).toBe("0%")
    expect(percent(2.5)).toBe("+250%")
  })
  it("tells how long ago", () => expect(ago(0, 26 * 3600_000)).toBe("yesterday"))
  it("keeps text readable on every heat colour", () => {
    for (const dark of [false, true])
      for (let c = -0.1; c <= 0.1; c += 0.005) {
        const h = heat(c, "1D", dark)
        expect(contrast(h.rgb, h.ink === "rgb(14 16 19)" ? [14, 16, 19] : [255, 255, 255])).toBeGreaterThan(4.5)
      }
  })
  it("fills the whole treemap without overlaps", () => {
    const tiles = treemap(SECTORS, 600, 300)
    expect(tiles.reduce((a, t) => a + t.w * t.h, 0)).toBeCloseTo(600 * 300, 0)
    for (const t of tiles) expect(t.x + t.w).toBeLessThanOrEqual(600.01)
  })
  it("survives damaged saved settings", () => {
    const p = cleanPrefs({ watchlist: ["AAPL", 4, "AAPL", "<b>"], holdings: [{ symbol: "AAPL", shares: -1, cost: 2 }], period: "9Z", cash: "x" })
    expect(p.watchlist).toEqual(["AAPL"])
    expect(p.holdings).toEqual([])
    expect(PERIODS).toContain(p.period)
  })
})
