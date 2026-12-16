import type { Period } from "./types"

const price = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })
const whole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })

export const money = (n: number) => price.format(n)
export const bigMoney = (n: number) => whole.format(n)
/** 0.031 -> "+3.1%". The minus is a real minus sign, so columns line up. */
export function percent(n: number, digits = Math.abs(n) >= 0.9995 ? 0 : Math.abs(n) < 0.0995 ? 2 : 1): string {
  const text = Math.abs(n * 100).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })
  return Number(text.replaceAll(",", "")) === 0 ? "0%" : `${n > 0 ? "+" : "−"}${text}%`
}
export const signedMoney = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${money(Math.abs(n))}`

export const PERIOD_WORDS: Record<Period, string> = {
  "1D": "today",
  "1W": "this week",
  "1M": "in a month",
  "3M": "in three months",
  "6M": "in six months",
  YTD: "this year",
  "1Y": "in a year",
  "3Y": "in three years",
  "5Y": "in five years",
}

export function ago(time: number, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - time) / 60_000))
  if (minutes < 60) return `${minutes} min ago`
  const h = Math.round(minutes / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  return d === 1 ? "yesterday" : `${d} days ago`
}
