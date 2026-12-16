import { useEffect, useRef, useState } from "react"
import { Link } from "react-router"
import { percent } from "@/lib/format"
import { heat } from "@/lib/heat"
import { useTheme } from "@/lib/theme"
import { treemap } from "@/lib/treemap"
import type { Period } from "@/lib/types"
import { SECTORS } from "@/lib/universe"

const GAP = 3
/** Rough width of a name's longest word at 12 px, enough to know whether it fits a tile. */
const wordWidth = (name: string) => Math.max(...name.split(" ").map((w) => w.length)) * 6.4

/** Tiles sized by the sector's weight in the S&P 500 and coloured by its move. */
export function SectorMap({ changes, period }: { changes: Map<string, number | null>; period: Period }) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const dark = useTheme() === "dark"
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [])
  return (
    <div ref={box} className="relative min-h-[30rem] flex-1">
      {treemap(SECTORS, size.w + GAP, size.h + GAP).map(({ item, x, y, w, h }) => {
        const change = changes.get(item.symbol) ?? null
        const { color, ink } = heat(change, period, dark)
        const small = w < 124 || h < 64
        const label = `${item.name}: ${change === null ? "no history" : percent(change)}, ${item.weight}% of the S&P 500`
        return (
          <Link
            key={item.symbol}
            to={`/symbol/${item.symbol}`}
            title={label}
            className={`absolute flex flex-col justify-between overflow-hidden rounded-md transition-[background-color] duration-200 hover:outline-2 hover:outline-offset-[-2px] focus-visible:z-10 ${small ? "p-1.5" : "p-2.5"}`}
            style={{ left: x, top: y, width: w - GAP, height: h - GAP, background: color, color: ink, outlineColor: ink }}
          >
            {/* A tile too narrow for its name shows the fund's symbol, the same one its page opens with. */}
            <span className={small ? "text-xs leading-tight font-semibold" : "text-sm leading-tight font-semibold"}>{small && (h < 62 ? item.name.length * 6.4 : wordWidth(item.name)) > w - GAP - 12 ? <>{item.symbol}<span className="sr-only"> {item.name}</span></> : item.name}</span>
            <span className={small ? "text-xs font-medium" : w > 180 && h > 120 ? "text-2xl font-semibold" : "text-sm font-medium"}>{change === null ? "–" : percent(change, small ? 1 : undefined)}</span>
          </Link>
        )
      })}
    </div>
  )
}
