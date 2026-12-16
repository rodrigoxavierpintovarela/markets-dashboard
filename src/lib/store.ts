import { useSyncExternalStore } from "react"
import { PERIODS, type Holding, type Period } from "./types"
import { isLive } from "./live"
import { FIRST_WATCHLIST, SAMPLE_CASH, SAMPLE_HOLDINGS } from "./universe"

/** What the person chose. It stays in this browser. */
export type Prefs = { watchlist: string[]; holdings: Holding[]; cash: number; period: Period; samplePortfolio: boolean }

const KEY = "markets:v1"
const first: Prefs = { watchlist: FIRST_WATCHLIST, holdings: SAMPLE_HOLDINGS, cash: SAMPLE_CASH, period: isLive ? "1D" : "1M", samplePortfolio: true }

const isSymbol = (s: unknown): s is string => typeof s === "string" && /^[A-Z0-9.^:-]{1,15}$/.test(s)
const amount = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0

/** Keeps only well-formed values, so a damaged save cannot stop the app from opening. */
export function cleanPrefs(value: unknown): Prefs {
  const v = (value && typeof value === "object" ? value : {}) as Partial<Prefs>
  return {
    watchlist: Array.isArray(v.watchlist) ? [...new Set(v.watchlist.filter(isSymbol))] : first.watchlist,
    holdings: Array.isArray(v.holdings) ? v.holdings.filter((h) => h && isSymbol(h.symbol) && amount(h.shares) && h.shares > 0 && amount(h.cost)).map(({ symbol, shares, cost }) => ({ symbol, shares, cost })) : first.holdings,
    cash: amount(v.cash) ? v.cash! : first.cash,
    period: PERIODS.includes(v.period as Period) ? v.period! : first.period,
    samplePortfolio: v.samplePortfolio ?? !Array.isArray(v.holdings),
  }
}

function read(): Prefs {
  try {
    return cleanPrefs(JSON.parse(localStorage.getItem(KEY) ?? "null"))
  } catch {
    return first
  }
}
let prefs = typeof localStorage === "undefined" ? first : read()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
if (typeof window !== "undefined")
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return
    prefs = read()
    emit()
  })

export function update(patch: Partial<Prefs>) {
  prefs = { ...prefs, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs))
  } catch {
    // Without storage the change still holds until the page closes.
  }
  emit()
}
export const getPrefs = () => prefs
export const usePrefs = (): Prefs =>
  useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, getPrefs)

export const watch = (symbol: string) => !prefs.watchlist.includes(symbol) && update({ watchlist: [...prefs.watchlist, symbol] })
export const unwatch = (symbol: string) => update({ watchlist: prefs.watchlist.filter((s) => s !== symbol) })
export const saveHolding = (h: Holding) =>
  update({ samplePortfolio: false, holdings: prefs.holdings.some((x) => x.symbol === h.symbol) ? prefs.holdings.map((x) => (x.symbol === h.symbol ? h : x)) : [...prefs.holdings, h] })
export const removeHolding = (symbol: string) => update({ samplePortfolio: false, holdings: prefs.holdings.filter((h) => h.symbol !== symbol) })
