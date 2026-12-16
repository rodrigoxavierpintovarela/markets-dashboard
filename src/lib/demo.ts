import { format } from "date-fns"
import { periodReturn, sma } from "./indicators"
import type { Bar, Match, Quote, Ratings, Story, Targets } from "./types"
import { ASSETS, COUNTRIES, NAMES, SECTORS } from "./universe"

/**
 * Invented market data. Each day's move comes from a fixed random seed for that symbol and date,
 * so the numbers stay the same on every visit and the history never changes. None of it is real.
 */

const START = Date.UTC(2020, 11, 1)
const ANCHOR = "2026-12-01"
const DAY = 86_400_000

/** Price on the anchor day, yearly swing, yearly drift, and how closely it follows the market. */
type Shape = [price: number, swing: number, drift: number, beta: number]
const SHAPES: Record<string, Shape> = {
  AAPL: [231, 0.26, 0.13, 1.1], MSFT: [438, 0.24, 0.16, 1.0], NVDA: [142, 0.48, 0.42, 1.7], GOOGL: [176, 0.29, 0.14, 1.1], AMZN: [207, 0.33, 0.15, 1.2], TSLA: [262, 0.56, 0.1, 1.6], META: [572, 0.38, 0.21, 1.2], JPM: [224, 0.24, 0.15, 1.0],
  SPY: [588, 0.04, 0.11, 1], QQQ: [512, 0.08, 0.14, 1.2], IWM: [222, 0.11, 0.06, 1.15], TLT: [94, 0.14, -0.05, -0.2], IEF: [95, 0.07, -0.02, -0.15], HYG: [79, 0.05, 0.01, 0.35],
  GLD: [248, 0.14, 0.11, 0.05], SLV: [29, 0.27, 0.07, 0.3], USO: [74, 0.34, 0.04, 0.4], CPER: [27, 0.22, 0.05, 0.6], URA: [31, 0.36, 0.13, 0.9], UUP: [29, 0.06, 0.02, -0.15], FXE: [98, 0.07, -0.01, 0.15], IBIT: [52, 0.58, 0.3, 1.2],
  EWJ: [69, 0.13, 0.05, 0.7], EWU: [35, 0.12, 0.05, 0.75], EWG: [32, 0.15, 0.04, 0.95], FXI: [31, 0.29, -0.04, 0.6], INDA: [53, 0.14, 0.08, 0.6], EWZ: [27, 0.25, 0.01, 0.9],
  XLK: [232, 0.1, 0.17, 1.25], XLV: [146, 0.1, 0.06, 0.65], XLF: [48, 0.1, 0.11, 1.0], XLY: [212, 0.12, 0.09, 1.25], XLC: [96, 0.11, 0.1, 1.05], XLI: [138, 0.09, 0.1, 1.0], XLE: [93, 0.22, 0.1, 0.7], XLP: [81, 0.09, 0.05, 0.5], XLU: [79, 0.14, 0.07, 0.45], XLRE: [43, 0.13, 0.03, 0.85], XLB: [92, 0.12, 0.05, 1.0],
}
const DRIFT: Record<string, number> = { LLY: 0.28, AVGO: 0.36, CRWD: 0.24, PANW: 0.22, APP: 0.4, AMD: 0.2, TSM: 0.26, RIVN: -0.3, NIO: -0.28, LI: -0.1, ENPH: -0.22, SEDG: -0.4, MRNA: -0.25, BEAM: -0.2, NTLA: -0.25, PYPL: -0.1, EL: -0.2, CPRI: -0.12 }

function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}
function mix(seed: number, n: number): number {
  let t = (seed + Math.imul(n, 0x9e3779b1)) | 0
  t = Math.imul(t ^ (t >>> 16), 0x21f0aaad)
  t = Math.imul(t ^ (t >>> 15), 0x735a2d97)
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296
}
const normal = (seed: number, n: number) => Math.sqrt(-2 * Math.log(mix(seed, n * 2) || 1e-9)) * Math.cos(2 * Math.PI * mix(seed, n * 2 + 1))

function shape(symbol: string): Shape {
  const known = SHAPES[symbol]
  if (known) return known
  const h = hash(symbol)
  return [12 + mix(h, 1) * 380, 0.3 + mix(h, 2) * 0.25, DRIFT[symbol] ?? mix(h, 3) * 0.22 - 0.02, 0.8 + mix(h, 4) * 0.7]
}

let days: { iso: string; n: number }[] = []
function tradingDays(now: Date): { iso: string; n: number }[] {
  const end = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  if (days.length && days.at(-1)!.n === lastWeekday(end)) return days
  days = []
  for (let t = START; t <= end; t += DAY) {
    const weekday = new Date(t).getUTCDay()
    if (weekday > 0 && weekday < 6) days.push({ iso: new Date(t).toISOString().slice(0, 10), n: t / DAY })
  }
  return days
}
function lastWeekday(end: number): number {
  const back = { 0: 2, 6: 1 }[new Date(end).getUTCDay()] ?? 0
  return end / DAY - back
}

const cache = new Map<string, Bar[]>()

export function demoHistory(symbol: string, now = new Date()): Bar[] {
  const list = tradingDays(now)
  const key = `${symbol} ${list.at(-1)!.iso}`
  const ready = cache.get(key)
  if (ready) return ready
  const [price, swing, drift, beta] = shape(symbol)
  const own = hash(symbol)
  const market = hash("market775")
  const daily = (swing * 0.7) / Math.sqrt(252)
  // The market has calmer and rougher months, as real ones do.
  const mood = (n: number) => 0.7 + 0.9 * mix(market, Math.floor(n / 45) + 9_000_000)
  let level = 0
  const path = list.map(({ n }) => {
    level += drift / 252 + beta * normal(market, n) * 0.0085 * mood(n) + normal(own, n) * daily * (mix(own, n + 5_000_000) > 0.985 ? 3 : 1)
    return level
  })
  const anchor = path[Math.max(0, list.findLastIndex((d) => d.iso <= ANCHOR))]
  const close = path.map((l) => price * Math.exp(l - anchor))
  const bars = list.map(({ iso, n }, i): Bar => {
    const c = close[i]
    const before = i ? close[i - 1] : c
    const open = before + (c - before) * (mix(own, n + 1_000_000) * 0.5)
    const reach = c * daily * 0.5
    return {
      time: iso,
      open,
      close: c,
      high: Math.max(open, c) + reach * mix(own, n + 2_000_000),
      low: Math.min(open, c) - reach * mix(own, n + 3_000_000),
      volume: Math.round((8e6 + mix(own, 7) * 4e7) * (0.7 + mix(own, n + 4_000_000) * 0.6 + Math.abs(c / before - 1) * 12)),
    }
  })
  cache.set(key, bars)
  return bars
}

export function demoQuote(symbol: string): Quote {
  const bars = demoHistory(symbol)
  return { price: bars.at(-1)!.close, previous: bars.at(-2)!.close }
}

export function demoTargets(symbol: string): Targets {
  const h = hash(`${symbol} targets`)
  const price = demoQuote(symbol).price
  const mean = price * (0.98 + mix(h, 1) * 0.24)
  return { mean, low: mean * (0.68 + mix(h, 2) * 0.12), high: mean * (1.16 + mix(h, 3) * 0.2), analysts: 18 + Math.floor(mix(h, 4) * 34) }
}

export function demoRatings(symbol: string): Ratings {
  const h = hash(`${symbol} ratings`)
  const n = demoTargets(symbol).analysts
  const mood = 0.35 + mix(h, 1) * 0.45
  const strongBuy = Math.round(n * mood * 0.45)
  const buy = Math.round(n * mood * 0.55)
  const rest = n - strongBuy - buy
  const strongSell = Math.round(rest * 0.06)
  const sell = Math.round(rest * 0.16)
  return { strongBuy, buy, hold: rest - sell - strongSell, sell, strongSell }
}

export const demoSearch = (text: string): Match[] => {
  const q = text.trim().toLowerCase()
  return [...NAMES].filter(([s, n]) => !q || s.toLowerCase().includes(q) || n.toLowerCase().includes(q)).map(([symbol, name]) => ({ symbol, name }))
}

const label = (symbol: string) => {
  const country = COUNTRIES.find((c) => c.symbol === symbol)
  const sector = SECTORS.find((s) => s.symbol === symbol)
  return country?.index ?? (sector ? `The ${sector.name.toLowerCase()} sector` : (ASSETS.find((a) => a.symbol === symbol)?.name ?? NAMES.get(symbol) ?? symbol))
}

/** News written from the invented prices themselves, so it never puts made-up words in a real publisher's mouth. */
export function demoNews(symbols: string[], perSymbol = 3): Story[] {
  const source = "Sample"
  const stories: Story[] = []
  for (const symbol of symbols) {
    const bars = demoHistory(symbol)
    const name = label(symbol)
    const closes = bars.map((b) => b.close)
    const move = (i: number) => closes[i] / closes[i - 1] - 1
    const s50 = sma(closes, 50)
    const s200 = sma(closes, 200)
    const found: Story[] = []
    for (let i = bars.length - 1; i > bars.length - 45 && found.length < perSymbol; i--) {
      const time = Date.parse(`${bars[i].time}T21:00:00Z`)
      const pct = Math.abs(move(i) * 100).toFixed(1)
      // The same thing happening twice would read as a repeated story, so only the latest is told.
      const add = (title: string, summary: string) => !found.some((s) => s.title === title) && found.push({ id: `${symbol}-${bars[i].time}-${found.length}`, title, summary, source, time, symbol })
      const year = closes.slice(Math.max(0, i - 251), i)
      let quiet = 1
      while (i - quiet > 1 && Math.abs(move(i - quiet)) < Math.abs(move(i))) quiet++
      const weeks = Math.round(quiet / 5)
      const month = periodReturn(bars.slice(0, i + 1), "1M") ?? 0
      const trail = `It closed at $${closes[i].toFixed(2)}, ${Math.abs(month) < 0.0005 ? "flat" : `${month > 0 ? "up" : "down"} ${Math.abs(month * 100).toFixed(1)}%`} over a month.`
      if (closes[i] > Math.max(...year)) add(`${name} closes at its highest in a year`, trail)
      else if (closes[i] < Math.min(...year)) add(`${name} closes at its lowest in a year`, trail)
      else if (s200[i] && s200[i - 1] && closes[i] > s200[i]! !== closes[i - 1] > s200[i - 1]!) add(`${name} moves ${closes[i] > s200[i]! ? "above" : "below"} its 200-day average`, trail)
      else if (weeks >= 5) add(`${name} ${move(i) > 0 ? "gains" : "loses"} ${pct}%, its biggest one-day move in ${weeks} weeks`, trail)
      else if (s50[i] && s50[i - 1] && closes[i] > s50[i]! !== closes[i - 1] > s50[i - 1]!) add(`${name} ${closes[i] > s50[i]! ? "climbs back above" : "slips below"} its 50-day average`, trail)
      else continue
      i -= 4
    }
    stories.push(...found)
  }
  return stories.filter((s) => s.time <= Date.now()).sort((a, b) => b.time - a.time)
}

export const demoDay = () => format(new Date(`${tradingDays(new Date()).at(-1)!.iso}T12:00:00`), "d MMMM yyyy")
