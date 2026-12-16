import { useSyncExternalStore } from "react"

type Theme = "light" | "dark"
const KEY = "markets:theme"
const media = window.matchMedia("(prefers-color-scheme: dark)")
const listeners = new Set<() => void>()

const read = (): Theme => {
  const saved = localStorage.getItem(KEY)
  if (saved === "light" || saved === "dark") return saved
  return media.matches ? "dark" : "light"
}
function apply() {
  const theme = read()
  document.documentElement.classList.toggle("dark", theme === "dark")
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0e1013" : "#ffffff")
  listeners.forEach((l) => l())
}
media.addEventListener("change", apply)
apply()

export const useTheme = (): Theme =>
  useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, read)

export function toggleTheme() {
  localStorage.setItem(KEY, read() === "dark" ? "light" : "dark")
  apply()
}
