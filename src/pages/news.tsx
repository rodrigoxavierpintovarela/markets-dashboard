import { useState } from "react"
import { Notice } from "@/components/box"
import { Stories } from "@/components/stories"
import { useNews } from "@/lib/market"
import { usePrefs } from "@/lib/store"
import { NAMES } from "@/lib/universe"
import { cn } from "@/lib/utils"

export function NewsPage() {
  const { watchlist, holdings } = usePrefs()
  const symbols = [...new Set([...watchlist, ...holdings.map((h) => h.symbol)])]
  const [only, setOnly] = useState<string | null>(null)
  const { stories, loading, error } = useNews(symbols, true)
  const shown = only ? stories.filter((s) => s.symbol === only) : stories
  return (
    <div className="grid gap-4 p-4 pb-10 sm:gap-6 sm:p-6 sm:pb-10">
      <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">News on what you follow</h1>
      <div role="group" aria-label="Show news for" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {[null, ...symbols].map((s) => (
          <button
            key={s ?? "all"}
            type="button"
            aria-pressed={only === s}
            onClick={() => setOnly(s)}
            className={cn("h-9 shrink-0 rounded-md border px-3 text-sm font-medium transition-colors duration-150", only === s ? "bg-foreground text-background border-foreground" : "hover:bg-soft")}
          >
            {s === null ? "Everything" : (NAMES.get(s) ?? s)}
          </button>
        ))}
      </div>
      <div className="bg-card overflow-hidden rounded-lg border">
        {shown.length ? <Stories stories={shown} showSymbol /> : <Notice>{loading ? "Getting the news" : (error?.message ?? "No news in the last two weeks.")}</Notice>}
      </div>
    </div>
  )
}
