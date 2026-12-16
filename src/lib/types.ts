/** One trading day. `time` is an ISO date. */
export type Bar = { time: string; open: number; high: number; low: number; close: number; volume: number }
export type Quote = { price: number; previous: number }
export type Targets = { low: number; mean: number; high: number; analysts: number }
export type Ratings = { strongBuy: number; buy: number; hold: number; sell: number; strongSell: number }
export type Story = { id: string; title: string; source: string; url?: string; time: number; symbol?: string; summary?: string }
export type Match = { symbol: string; name: string }
export type Holding = { symbol: string; shares: number; cost: number }

export const PERIODS = ["1D", "1W", "1M", "3M", "6M", "YTD", "1Y", "3Y", "5Y"] as const
export type Period = (typeof PERIODS)[number]
