import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { hasHistory, isLive } from "@/lib/live"

/** Always says where the numbers come from. */
export function DataBadge() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="sm" variant="secondary">
          {isLive ? "Live data" : "Sample data"}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="grid w-80 gap-2 text-sm">
        {isLive ? (
          <>
            <p>Prices, analyst data and news come from Finnhub.</p>
            <p>{hasHistory ? "Daily history comes from Alpha Vantage." : "Charts and longer periods need an Alpha Vantage key. The README explains how to add it."}</p>
            <p>Bond yields and economic figures by country are sample figures.</p>
          </>
        ) : (
          <>
            <p>Every price, target and news item here is invented, so the app can be tried without an account.</p>
            <p>For real prices, add your own free Finnhub and Alpha Vantage keys. The README explains how.</p>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}
