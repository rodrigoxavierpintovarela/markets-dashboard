import type { Period } from "./types"

/** The move that earns the strongest colour, by period. */
const FULL: Record<Period, number> = { "1D": 0.02, "1W": 0.04, "1M": 0.08, "3M": 0.14, "6M": 0.2, YTD: 0.28, "1Y": 0.28, "3Y": 0.7, "5Y": 1.2 }
type Rgb = [number, number, number]
const LIGHT: Record<"none" | "up" | "down", Rgb> = { none: [229, 231, 236], up: [45, 160, 104], down: [222, 84, 77] }
const DARK: Record<"none" | "up" | "down", Rgb> = { none: [52, 56, 65], up: [58, 178, 120], down: [226, 92, 84] }

const luminance = (c: Rgb) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a: Rgb, b: Rgb) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}
const INK: Rgb = [14, 16, 19]
const PAPER: Rgb = [255, 255, 255]

/** Colour for a change: grey near zero, then greener or redder, with the text colour that reads best on it. */
export function heat(change: number | null, period: Period, dark: boolean): { color: string; ink: string; rgb: Rgb } {
  const set = dark ? DARK : LIGHT
  const t = change === null ? 0 : Math.min(1, Math.abs(change) / FULL[period]) ** 0.75
  const to = (change ?? 0) >= 0 ? set.up : set.down
  const rgb = set.none.map((v, i) => Math.round(v + (to[i] - v) * t)) as Rgb
  const ink = contrast(rgb, INK) >= contrast(rgb, PAPER) ? INK : PAPER
  return { color: `rgb(${rgb.join(" ")})`, ink: `rgb(${ink.join(" ")})`, rgb }
}
