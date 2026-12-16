import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { update, usePrefs } from "@/lib/store"
import { PERIODS, type Period } from "@/lib/types"

const FULL: Record<Period, string> = { "1D": "Today", "1W": "One week", "1M": "One month", "3M": "Three months", "6M": "Six months", YTD: "This year", "1Y": "One year", "3Y": "Three years", "5Y": "Five years" }

/** One period for the whole app, so every page compares the same stretch of time. */
export function PeriodPicker({ from = "1D" }: { from?: Period }) {
  const { period } = usePrefs()
  const options = PERIODS.slice(PERIODS.indexOf(from))
  const value = options.includes(period) ? period : options[0]
  const change = (p: string) => p && update({ period: p as Period })
  return (
    <>
      <ToggleGroup type="single" variant="outline" value={value} onValueChange={change} aria-label="Period" className="hidden md:flex">
        {options.map((p) => (
          <ToggleGroupItem key={p} value={p} aria-label={FULL[p]} className="min-w-10 px-2 lg:min-w-11 lg:px-2.5">
            {p}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="md:hidden">
        <Select value={value} onValueChange={change}>
          <SelectTrigger aria-label="Period" className="border-border bg-background dark:bg-background dark:hover:bg-soft w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((p) => (
              <SelectItem key={p} value={p}>
                {FULL[p]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  )
}
