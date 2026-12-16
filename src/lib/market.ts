import { useEffect, useMemo } from "react"
import { QueryClient, useQueries, useQuery, useQueryClient } from "@tanstack/react-query"
import { demoHistory, demoNews, demoQuote, demoRatings, demoTargets } from "./demo"
import { periodReturn } from "./indicators"
import { hasHistory, isLive, liveHistory, liveNews, liveQuote, liveRatings, liveTargets, savedHistory, streamTrades } from "./live"
import type { Bar, Period, Quote, Story } from "./types"

export const client = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 5 * 60_000, gcTime: 60 * 60_000 } } })

/** Sample data is worked out on the spot, so the demo never shows a loading screen. */
const source = <T,>(key: string[], live: (signal: AbortSignal) => Promise<T>, demo: () => T, wanted = true) =>
  isLive ? { queryKey: key, queryFn: ({ signal }: { signal: AbortSignal }) => live(signal), enabled: wanted } : { queryKey: key, queryFn: demo, initialData: demo, staleTime: Infinity }

const quoteOf = (symbol: string) => source<Quote>(["quote", symbol], (s) => liveQuote(symbol, s), () => demoQuote(symbol))
const historyOf = (symbol: string, load: boolean) => ({
  ...source<Bar[]>(["history", symbol], (s) => liveHistory(symbol, s), () => demoHistory(symbol), hasHistory && (load || !!savedHistory(symbol))),
  ...(isLive && { staleTime: 12 * 60 * 60_000, retry: false }),
})

export type Row = { symbol: string; quote?: Quote; bars?: Bar[]; failed: boolean; problem?: string }

/** Prices for a list of symbols. `load` also asks for the daily history of each one that is not saved yet. */
export function useRows(symbols: string[], load = false): Row[] {
  const quotes = useQueries({ queries: symbols.map(quoteOf) })
  const histories = useQueries({ queries: symbols.map((s) => historyOf(s, load)) })
  return symbols.map((symbol, i) => ({ symbol, quote: quotes[i].data, bars: histories[i].data, failed: quotes[i].isError, problem: (quotes[i].error ?? histories[i].error)?.message }))
}
export const useQuote = (symbol: string) => useQuery(quoteOf(symbol))
export const useHistory = (symbol: string, load = true) => useQuery({ ...historyOf(symbol, load), enabled: !!symbol && (!isLive || (hasHistory && load)) })
export const useTargets = (symbol: string) => useQuery(source(["targets", symbol], (s) => liveTargets(symbol, s), () => demoTargets(symbol)))
export const useRatings = (symbol: string) => useQuery(source(["ratings", symbol], (s) => liveRatings(symbol, s), () => demoRatings(symbol)))

export function useNews(symbols: string[], general = false): { stories: Story[]; loading: boolean; error: Error | null } {
  const keys = general ? ["", ...symbols] : symbols
  const each = symbols.length > 1 ? 3 : 6
  const list = useQueries({
    queries: keys.map((s) =>
      source<Story[]>(["news", s, String(each)], (signal) => liveNews(s || undefined, signal), () => (s ? demoNews([s], each) : [])),
    ),
  })
  const stories = [...new Map(list.flatMap((q) => q.data ?? []).map((s) => [s.id, s])).values()].sort((a, b) => b.time - a.time)
  return { stories, loading: list.some((q) => q.isLoading), error: list.every((q) => q.isError) ? (list[0]?.error ?? null) : null }
}

/** Change of one row over a period, or null when there is not enough history. */
export function changeOf(row: Row, period: Period): number | null {
  if (!row.quote) return null
  if (period === "1D") return row.quote.price / row.quote.previous - 1
  return row.bars ? periodReturn(row.bars, period, row.quote.price) : null
}

/** Keeps prices moving while the app is open, when live data is on. */
export function useLiveTrades(symbols: string[]) {
  const queries = useQueryClient()
  const key = [...new Set(symbols)].sort().join()
  const list = useMemo(() => (key ? key.split(",") : []), [key])
  useEffect(() => {
    if (!isLive || !list.length) return
    const latest = new Map<string, number>()
    // Trades can arrive many times a second. The screen takes the newest once a second.
    const timer = setInterval(() => {
      latest.forEach((price, symbol) => queries.setQueryData<Quote>(["quote", symbol], (q) => q && { ...q, price }))
      latest.clear()
    }, 1000)
    const stop = streamTrades(list, (symbol, price) => latest.set(symbol, price))
    return () => {
      clearInterval(timer)
      stop()
    }
  }, [list, queries])
}
