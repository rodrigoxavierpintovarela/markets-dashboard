import { format, parseISO, subDays, subMonths, subYears } from "date-fns"
import type { Bar, Period } from "./types"

export type Line = (number | null)[]

export function sma(values: number[], n: number): Line {
  let sum = 0
  return values.map((v, i) => {
    sum += v
    if (i >= n) sum -= values[i - n]
    return i >= n - 1 ? sum / n : null
  })
}

export function ema(values: number[], n: number): Line {
  const k = 2 / (n + 1)
  let last = 0
  return values.map((v, i) => {
    if (i < n - 1) return null
    if (i === n - 1) last = values.slice(0, n).reduce((a, b) => a + b, 0) / n
    else last = v * k + last * (1 - k)
    return last
  })
}

/** Bollinger bands: the 20-day average, two standard deviations either side. */
export function bollinger(values: number[], n = 20, width = 2): { upper: Line; lower: Line } {
  const mid = sma(values, n)
  const spread = mid.map((m, i) => (m === null ? null : width * Math.sqrt(values.slice(i - n + 1, i + 1).reduce((a, v) => a + (v - m) ** 2, 0) / n)))
  return { upper: mid.map((m, i) => (m === null ? null : m + spread[i]!)), lower: mid.map((m, i) => (m === null ? null : m - spread[i]!)) }
}

/** Relative strength index with Wilder's smoothing. */
export function rsi(values: number[], n = 14): Line {
  let gain = 0
  let loss = 0
  return values.map((v, i) => {
    if (i === 0) return null
    const d = v - values[i - 1]
    const up = Math.max(d, 0)
    const down = Math.max(-d, 0)
    if (i <= n) {
      gain += up / n
      loss += down / n
      if (i < n) return null
    } else {
      gain = (gain * (n - 1) + up) / n
      loss = (loss * (n - 1) + down) / n
    }
    return loss === 0 ? (gain === 0 ? 50 : 100) : 100 - 100 / (1 + gain / loss)
  })
}

export function macd(values: number[]): { line: Line; signal: Line; gap: Line } {
  const fast = ema(values, 12)
  const slow = ema(values, 26)
  const line = values.map((_, i) => (fast[i] === null || slow[i] === null ? null : fast[i]! - slow[i]!))
  const start = line.findIndex((v) => v !== null)
  const known = start < 0 ? [] : (line.slice(start) as number[])
  const signal: Line = [...Array<null>(values.length - known.length).fill(null), ...ema(known, 9)]
  return { line, signal, gap: line.map((v, i) => (v === null || signal[i] === null ? null : v - signal[i]!)) }
}

const START: Record<Exclude<Period, "1D" | "YTD">, (d: Date) => Date> = {
  "1W": (d) => subDays(d, 7),
  "1M": (d) => subMonths(d, 1),
  "3M": (d) => subMonths(d, 3),
  "6M": (d) => subMonths(d, 6),
  "1Y": (d) => subYears(d, 1),
  "3Y": (d) => subYears(d, 3),
  "5Y": (d) => subYears(d, 5),
}

/** Index of the close a period is measured from, or -1 when the history does not reach that far back. */
export function startIndex(bars: Bar[], period: Period): number {
  if (!bars.length) return -1
  if (period === "1D") return bars.length - 2
  const last = bars[bars.length - 1].time
  const from = period === "YTD" ? `${Number(last.slice(0, 4)) - 1}-12-31` : format(START[period](parseISO(last)), "yyyy-MM-dd")
  return bars.findLastIndex((b) => b.time <= from)
}

/** Change over a period as a fraction, such as 0.031 for 3.1%. */
export function periodReturn(bars: Bar[], period: Period, price = bars.at(-1)?.close): number | null {
  const i = startIndex(bars, period)
  return i < 0 || price === undefined ? null : price / bars[i].close - 1
}

export type Reading = { name: string; value: string; meaning: string; tone: "up" | "down" | "flat" }

/** The latest indicator values, each with what it usually means in plain words. */
export function readings(bars: Bar[], money: (n: number) => string): Reading[] {
  const closes = bars.map((b) => b.close)
  const price = closes.at(-1)
  if (price === undefined) return []
  const out: Reading[] = []
  const s50 = sma(closes, 50).at(-1) ?? null
  const s200 = sma(closes, 200).at(-1) ?? null
  if (s50 !== null) out.push({ name: "50-day average", value: money(s50), meaning: price >= s50 ? "Price is above it, a rising short trend" : "Price is below it, a falling short trend", tone: price >= s50 ? "up" : "down" })
  if (s200 !== null) out.push({ name: "200-day average", value: money(s200), meaning: price >= s200 ? "Price is above it, a rising long trend" : "Price is below it, a falling long trend", tone: price >= s200 ? "up" : "down" })
  const r = rsi(closes).at(-1) ?? null
  if (r !== null) out.push({ name: "RSI, 14 days", value: r.toFixed(0), meaning: r >= 70 ? "Over 70, bought heavily of late" : r <= 30 ? "Under 30, sold heavily of late" : "Between 30 and 70, neither extreme", tone: "flat" })
  const m = macd(closes)
  const gap = m.gap.at(-1) ?? null
  if (gap !== null) out.push({ name: "MACD", value: m.line.at(-1)!.toFixed(2), meaning: gap >= 0 ? "Above its signal line, momentum is building" : "Below its signal line, momentum is fading", tone: gap >= 0 ? "up" : "down" })
  const b = bollinger(closes)
  const [hi, lo] = [b.upper.at(-1) ?? null, b.lower.at(-1) ?? null]
  if (hi !== null && lo !== null) out.push({ name: "Bollinger bands", value: `${money(lo)} to ${money(hi)}`, meaning: price > hi ? "Price is over the upper band" : price < lo ? "Price is under the lower band" : "Price is inside its usual range", tone: "flat" })
  const year = bars.slice(-252)
  if (year.length > 60) {
    const high = Math.max(...year.map((x) => x.high))
    const low = Math.min(...year.map((x) => x.low))
    out.push({ name: year.length >= 250 ? "52-week range" : `Range, last ${year.length} days`, value: `${money(low)} to ${money(high)}`, meaning: `${Math.round((1 - price / high) * 100)}% under the high`, tone: "flat" })
  }
  return out
}
