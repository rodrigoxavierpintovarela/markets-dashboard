import { lazy, Suspense, useEffect, useState } from "react"
import { Globe, Newspaper, Search, Star, Wallet } from "lucide-react"
import { HashRouter, Navigate, NavLink, Route, Routes, useLocation } from "react-router"
import { Notice } from "@/components/box"
import { DataBadge } from "@/components/data-badge"
import { ErrorBoundary } from "@/components/error-boundary"
import { Logo } from "@/components/logo"
import { SearchDialog } from "@/components/symbol-search"
import { ThemeButton } from "@/components/theme-button"
import { Button } from "@/components/ui/button"
import { Toaster } from "@/components/ui/sonner"
import { useLiveTrades } from "@/lib/market"
import { usePrefs } from "@/lib/store"
import { COUNTRIES } from "@/lib/universe"
import { cn } from "@/lib/utils"
import { MarketsPage } from "@/pages/markets"
import { NewsPage } from "@/pages/news"
import { WatchlistPage } from "@/pages/watchlist"

const SymbolPage = lazy(() => import("@/pages/symbol"))
const PortfolioPage = lazy(() => import("@/pages/portfolio"))

const PAGES = [
  { to: "/", label: "Markets", icon: Globe },
  { to: "/watchlist", label: "Watchlist", icon: Star },
  { to: "/portfolio", label: "Portfolio", icon: Wallet },
  { to: "/news", label: "News", icon: Newspaper },
]

export function App() {
  return (
    <HashRouter>
      <Shell />
      <Toaster />
    </HashRouter>
  )
}

function Shell() {
  const [searching, setSearching] = useState(false)
  const { watchlist, holdings } = usePrefs()
  const { pathname } = useLocation()
  useLiveTrades([...watchlist, ...holdings.map((h) => h.symbol), ...COUNTRIES.map((c) => c.symbol)])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea, select, [role=dialog]")
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) {
        e.preventDefault()
        setSearching(true)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])
  useEffect(() => {
    document.querySelector("main")?.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4 sm:gap-6 sm:px-6">
      <button type="button" onClick={() => document.querySelector("main")?.focus()} className="bg-foreground text-background fixed top-2 left-2 z-50 -translate-y-20 rounded-md px-3 py-2 text-sm font-medium focus:translate-y-0">
        Skip to the content
      </button>
        <NavLink to="/" className="flex items-center gap-2 text-base font-semibold" aria-label="Markets dashboard, home">
          <Logo className="size-7" /> <span className="hidden lg:inline">Markets dashboard</span>
        </NavLink>
        <nav aria-label="Pages" className="hidden h-full gap-1 sm:flex">
          {PAGES.map((p) => (
            <NavLink
              key={p.to}
              to={p.to}
              end={p.to === "/"}
              className={({ isActive }) =>
                cn("relative flex items-center px-3 text-sm font-medium transition-colors", isActive ? "after:bg-foreground after:absolute after:inset-x-3 after:-bottom-px after:h-0.5" : "text-muted-foreground hover:text-foreground")
              }
            >
              {p.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-1.5">
          <Button variant="outline" onClick={() => setSearching(true)} className="text-muted-foreground min-w-0 shrink justify-start font-normal md:w-40 lg:w-56" aria-label="Find a symbol">
            <Search /> <span className="hidden md:inline">Find a symbol</span>
            <kbd className="ml-auto hidden font-sans text-xs md:inline">/</kbd>
          </Button>
          <DataBadge />
          <ThemeButton />
        </div>
      </header>
      <main tabIndex={-1} className="outline-none min-h-0 flex-1 overflow-y-auto">
        <ErrorBoundary key={pathname} fallback={<Notice>This page ran into a problem. Reload it, or open another one.</Notice>}>
        <Suspense fallback={<div className="bg-soft m-4 h-80 animate-pulse rounded-lg sm:m-6" role="status" aria-label="Loading" />}>
          <Routes>
            <Route path="/" element={<MarketsPage />} />
            <Route path="/watchlist" element={<WatchlistPage onAdd={() => setSearching(true)} />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/news" element={<NewsPage />} />
            <Route path="/symbol/:symbol" element={<SymbolPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        </ErrorBoundary>
      </main>
      <nav aria-label="Pages" className="pb-safe bg-card grid shrink-0 grid-cols-4 border-t sm:hidden">
        {PAGES.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => cn("flex h-13 flex-col items-center justify-center gap-0.5 text-xs font-medium", isActive ? "text-foreground" : "text-muted-foreground")}>
            <Icon className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>
      <SearchDialog open={searching} onOpenChange={setSearching} />
    </div>
  )
}
