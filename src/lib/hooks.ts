import { useEffect, useState, useSyncExternalStore } from "react"

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (l) => {
      const m = window.matchMedia(query)
      m.addEventListener("change", l)
      return () => m.removeEventListener("change", l)
    },
    () => window.matchMedia(query).matches,
  )
}

/** The current time, refreshed every 30 seconds and whenever the app comes back to the front. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const tick = () => setNow(new Date())
    const id = setInterval(tick, 30_000)
    document.addEventListener("visibilitychange", tick)
    return () => {
      clearInterval(id)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [])
  return now
}
