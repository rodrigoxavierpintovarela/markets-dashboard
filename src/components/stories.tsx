import { Link } from "react-router"
import { ago } from "@/lib/format"
import type { Story } from "@/lib/types"
import { NAMES } from "@/lib/universe"
import { cn } from "@/lib/utils"

/** News items. A real one opens at its publisher, a sample one opens the company it is about. */
export function Stories({ stories, showSymbol = false }: { stories: Story[]; showSymbol?: boolean }) {
  const link = "font-medium after:absolute after:inset-0"
  return (
    <ul className="divide-y">
      {stories.map((s) => (
        <li
          key={s.id}
          className={cn(
            "relative grid gap-x-6 gap-y-0.5 px-4 py-3 text-sm sm:px-5 lg:h-13 lg:items-center lg:py-0",
            showSymbol ? "lg:grid-cols-[9rem_1.1fr_1fr_11rem]" : "lg:grid-cols-[1.1fr_1fr_11rem]",
            (s.url || (s.symbol && showSymbol)) && "hover:bg-soft",
          )}
        >
          {showSymbol && <span className="text-muted-foreground truncate">{s.symbol ? (NAMES.get(s.symbol) ?? s.symbol) : "Markets"}</span>}
          <span className="min-w-0 text-pretty lg:line-clamp-2" title={s.title}>
            {s.url ? (
              <a href={s.url} target="_blank" rel="noreferrer" className={link}>
                {s.title}
              </a>
            ) : s.symbol && showSymbol ? (
              <Link to={`/symbol/${encodeURIComponent(s.symbol)}`} className={link}>
                {s.title}
              </Link>
            ) : (
              <span className="font-medium">{s.title}</span>
            )}
          </span>
          <span className="text-muted-foreground line-clamp-2" title={s.summary}>
            {s.summary}
          </span>
          <span className="text-muted-foreground truncate lg:text-right">
            {s.source}, {ago(s.time)}
          </span>
        </li>
      ))}
    </ul>
  )
}
