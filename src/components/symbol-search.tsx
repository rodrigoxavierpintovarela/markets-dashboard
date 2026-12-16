import { useDeferredValue, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Command } from "cmdk"
import { Search } from "lucide-react"
import { useNavigate } from "react-router"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { demoSearch } from "@/lib/demo"
import { isLive, liveSearch } from "@/lib/live"
import { usePrefs } from "@/lib/store"
import type { Match } from "@/lib/types"
import { NAMES } from "@/lib/universe"

/** Finds a company, fund or index by name or symbol. Arrow keys move, Enter picks. */
export function SymbolSearch({ onPick, skip }: { onPick: (m: Match) => void; skip?: string }) {
  const [text, setText] = useState("")
  const [at, setAt] = useState("")
  const q = useDeferredValue(text.trim())
  const { watchlist } = usePrefs()
  const remote = useQuery({ queryKey: ["search", q.toLowerCase()], queryFn: ({ signal }) => liveSearch(q, signal), enabled: isLive && q.length > 1, staleTime: Infinity })
  const local = q ? demoSearch(q) : watchlist.map((symbol) => ({ symbol, name: NAMES.get(symbol) ?? symbol }))
  // An exact symbol comes first, then symbols that start with the text, then names.
  const rank = (m: Match) => (m.symbol.toLowerCase() === q.toLowerCase() ? 0 : m.symbol.toLowerCase().startsWith(q.toLowerCase()) ? 1 : 2)
  const found = [...new Map([...(remote.data ?? []), ...local].map((m) => [m.symbol, m])).values()].filter((m) => m.symbol !== skip).sort((a, b) => (q ? rank(a) - rank(b) : 0)).slice(0, 40)
  // Enter always has something to pick: the row you moved to, or the best match.
  const active = found.some((m) => m.symbol === at) ? at : (found[0]?.symbol ?? "")
  return (
    <Command shouldFilter={false} loop label="Find a symbol" value={active} onValueChange={setAt}>
      <div className="flex items-center gap-2 border-b px-3">
        <Search className="text-muted-foreground size-4 shrink-0" />
        <Command.Input value={text} onValueChange={(t) => {
            setText(t)
            setAt("")
          }} autoFocus placeholder="Apple, NVDA, gold" className="placeholder:text-muted-foreground h-12 w-full bg-transparent text-base outline-none" />
      </div>
      <Command.List className="h-72 overflow-y-auto p-1.5">
        {!q && <p className="text-muted-foreground px-2.5 py-1.5 text-sm">Your watchlist</p>}
        <Command.Empty className="text-muted-foreground py-10 text-center text-sm">{remote.isFetching ? "Looking" : q ? `Nothing called "${q}"` : "Nothing in it yet. Type a name above."}</Command.Empty>
        {found.map((m) => (
          <Command.Item key={m.symbol} value={m.symbol} onSelect={() => onPick(m)} className="data-[selected=true]:bg-soft flex h-10 items-center gap-3 rounded-md px-2.5 text-sm">
            <span className="w-16 shrink-0 font-semibold">{m.symbol}</span>
            <span className="truncate">{m.name}</span>
          </Command.Item>
        ))}
      </Command.List>
    </Command>
  )
}

export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate()
  return (
    <PickDialog
      title="Find a symbol"
      open={open}
      onOpenChange={onOpenChange}
      onPick={(m) => navigate(`/symbol/${encodeURIComponent(m.symbol)}`)}
    />
  )
}

export function PickDialog({ title, open, onOpenChange, onPick, skip }: { title: string; open: boolean; onOpenChange: (open: boolean) => void; onPick: (m: Match) => void; skip?: string }) {
  // Each opening starts with an empty field, also when it comes right after closing.
  const [opened, setOpened] = useState({ open, times: 0 })
  if (opened.open !== open) setOpened({ open, times: opened.times + (open ? 1 : 0) })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} aria-describedby={undefined} className="top-[12%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <SymbolSearch
          key={opened.times}
          skip={skip}
          onPick={(m) => {
            onOpenChange(false)
            onPick(m)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
