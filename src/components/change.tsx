import { percent } from "@/lib/format"
import { cn } from "@/lib/utils"

/** A change with its sign and colour. Zero and unknown stay neutral. */
export function Change({ value, className, digits }: { value: number | null; className?: string; digits?: number }) {
  if (value === null)
    return (
      <span className={cn("text-muted-foreground", className)} title="No figure for this period">
        <span aria-hidden="true">–</span>
        <span className="sr-only">no figure</span>
      </span>
    )
  const text = percent(value, digits)
  return <span className={cn("font-medium", text === "0%" ? "text-muted-foreground" : value > 0 ? "text-up" : "text-down", className)}>{text}</span>
}
