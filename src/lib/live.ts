import type { Bar, Match, Quote, Ratings, Story, Targets } from "./types"

const FINNHUB = import.meta.env.VITE_FINNHUB_KEY?.trim()
const ALPHA = import.meta.env.VITE_ALPHA_VANTAGE_KEY?.trim()
const FULL = import.meta.env.VITE_ALPHA_VANTAGE_FULL === "true"

/** Real data needs a Finnhub key. Without one the whole app stays on sample data, so the two never mix. */
export const isLive = !!FINNHUB
export const hasHistory = isLive && !!ALPHA

export class DataError extends Error {}

/** Starts requests one after another, spaced out to stay under a provider's limit. One whose page was left is skipped. */
export function spaced(gap: number) {
  let last: Promise<unknown> = Promise.resolve()
  let ready = 0
  return <T>(job: () => Promise<T>, signal?: AbortSignal): Promise<T> => {
    const turn = last.then(async () => {
      signal?.throwIfAborted()
      const wait = ready - Date.now()
      if (wait > 0) await new Promise((r) => setTimeout(r, wait))
      signal?.throwIfAborted()
      ready = Date.now() + gap
    })
    last = turn.catch(() => {})
    return turn.then(job)
  }
}
const finnhubTurn = spaced(1050) // 60 requests a minute on the free plan
const alphaTurn = spaced(1500)

async function finnhub<T>(path: string, params: Record<string, string>, signal?: AbortSignal): Promise<T> {
  return finnhubTurn(async () => {
    const res = await fetch(`https://finnhub.io/api/v1/${path}?${new URLSearchParams(params)}`, { headers: { "X-Finnhub-Token": FINNHUB! }, signal })
    if (res.status === 401) throw new DataError("Finnhub did not accept the key in your .env file.")
    if (res.status === 403) throw new DataError("Your Finnhub plan does not include this.")
    if (res.status === 429) throw new DataError("Finnhub's limit for this minute is used up. It starts again shortly.")
    if (!res.ok) throw new DataError("Finnhub did not answer. Try again in a moment.")
    return res.json() as Promise<T>
  }, signal)
}

export async function liveQuote(symbol: string, signal?: AbortSignal): Promise<Quote> {
  const q = await finnhub<{ c: number; pc: number }>("quote", { symbol }, signal)
  if (!q.c) throw new DataError(`Finnhub has no price for ${symbol}.`)
  return { price: q.c, previous: q.pc || q.c }
}

export async function liveTargets(symbol: string, signal?: AbortSignal): Promise<Targets | null> {
  const t = await finnhub<{ targetLow: number; targetMean: number; targetHigh: number; numberAnalysts?: number }>("stock/price-target", { symbol }, signal)
  return t.targetMean ? { low: t.targetLow, mean: t.targetMean, high: t.targetHigh, analysts: t.numberAnalysts ?? 0 } : null
}

export async function liveRatings(symbol: string, signal?: AbortSignal): Promise<Ratings | null> {
  const list = await finnhub<(Ratings & { period: string })[]>("stock/recommendation", { symbol }, signal)
  return [...list].sort((a, b) => b.period.localeCompare(a.period))[0] ?? null
}

type RawStory = { id: number; headline: string; source: string; url: string; datetime: number; summary: string }
const toStory = (symbol?: string) => (r: RawStory): Story => ({ id: String(r.id), title: r.headline, source: r.source, url: safeLink(r.url), time: r.datetime * 1000, summary: r.summary, symbol })
/** Only web links, so a feed can never hand the page a script to run. */
export const safeLink = (url: string): string | undefined => (/^https?:\/\//i.test(url) ? url : undefined)

export async function liveNews(symbol?: string, signal?: AbortSignal): Promise<Story[]> {
  if (!symbol) return (await finnhub<RawStory[]>("news", { category: "general" }, signal)).slice(0, 40).map(toStory())
  const day = (back: number) => new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10)
  return (await finnhub<RawStory[]>("company-news", { symbol, from: day(14), to: day(0) }, signal)).slice(0, 20).map(toStory(symbol))
}

export async function liveSearch(q: string, signal?: AbortSignal): Promise<Match[]> {
  const found = await finnhub<{ result: { symbol: string; description: string; type: string }[] }>("search", { q, exchange: "US" }, signal)
  return found.result.slice(0, 12).map((r) => ({ symbol: r.symbol, name: r.description }))
}

const STORE = "markets:history:"
const today = () => new Date().toISOString().slice(0, 10)

/** Turns Alpha Vantage's answer into bars, oldest first. */
export function parseDaily(json: Record<string, unknown>): Bar[] {
  const series = json["Time Series (Daily)"] as Record<string, Record<string, string>> | undefined
  if (!series) {
    const note = String(json["Information"] ?? json["Note"] ?? json["Error Message"] ?? "")
    if (/rate limit|per day|per minute|call frequency/i.test(note)) throw new DataError("Alpha Vantage's free limit of 25 requests is used up for today.")
    if (/premium/i.test(note)) throw new DataError("Your Alpha Vantage plan does not include the full history.")
    throw new DataError("Alpha Vantage has no history for this symbol.")
  }
  return Object.entries(series)
    .map(([time, r]) => ({ time, open: Number(r["1. open"]), high: Number(r["2. high"]), low: Number(r["3. low"]), close: Number(r["4. close"]), volume: Number(r["5. volume"]) }))
    .sort((a, b) => a.time.localeCompare(b.time))
}

/** Daily bars, kept on the device for the day because the free plan allows 25 requests. */
export function savedHistory(symbol: string): Bar[] | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE + symbol) ?? "null") as { day: string; bars: Bar[] } | null
    return saved?.day === today() ? saved.bars : undefined
  } catch {
    return undefined
  }
}

export async function liveHistory(symbol: string, signal?: AbortSignal): Promise<Bar[]> {
  const saved = savedHistory(symbol)
  if (saved) return saved
  return alphaTurn(async () => {
    const params = new URLSearchParams({ function: "TIME_SERIES_DAILY", symbol, outputsize: FULL ? "full" : "compact", apikey: ALPHA! })
    const res = await fetch(`https://www.alphavantage.co/query?${params}`, { signal })
    if (!res.ok) throw new DataError("Alpha Vantage did not answer. Try again in a moment.")
    const bars = parseDaily((await res.json()) as Record<string, unknown>).slice(-1300)
    try {
      localStorage.setItem(STORE + symbol, JSON.stringify({ day: today(), bars }))
    } catch {
      // A full browser store only means the history is asked for again next time.
    }
    return bars
  }, signal)
}

/** Live trades over one shared connection. Returns a function that stops listening. */
export function streamTrades(symbols: string[], onTrade: (symbol: string, price: number) => void): () => void {
  let socket: WebSocket | null = null
  let stopped = false
  let wait = 2000
  const open = () => {
    socket = new WebSocket(`wss://ws.finnhub.io?token=${encodeURIComponent(FINNHUB!)}`)
    socket.onopen = () => {
      wait = 2000
      for (const symbol of symbols.slice(0, 50)) socket?.send(JSON.stringify({ type: "subscribe", symbol }))
    }
    socket.onmessage = (e) => {
      const message = JSON.parse(String(e.data)) as { type: string; data?: { s: string; p: number }[] }
      if (message.type !== "trade") return
      const last = new Map(message.data?.map((t) => [t.s, t.p]))
      last.forEach((price, symbol) => onTrade(symbol, price))
    }
    socket.onclose = () => {
      if (stopped) return
      setTimeout(() => !stopped && open(), wait)
      wait = Math.min(wait * 2, 60_000)
    }
  }
  open()
  return () => {
    stopped = true
    socket?.close()
  }
}
