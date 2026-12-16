import { cn } from "@/lib/utils"

export function Box({ title, note, className, children }: { title: string; note?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("bg-card flex min-w-0 flex-col rounded-lg border p-4 sm:p-5", className)}>
      <div className="mb-3 flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-base font-semibold">{title}</h2>
        {note}
      </div>
      {children}
    </section>
  )
}

/** Marks figures that stay invented even when live prices are on. */
export function SampleTag() {
  return <span className="bg-soft text-muted-foreground rounded-sm px-1.5 py-0.5 text-xs font-medium">Sample figures</span>
}

/** Says once, in plain words, why some figures are missing. */
export function Problem({ rows }: { rows: { problem?: string }[] }) {
  const text = rows.find((r) => r.problem)?.problem
  return text ? (
    <p role="status" className="bg-soft rounded-md px-4 py-2.5 text-sm">
      Some figures are missing. {text}
    </p>
  ) : null
}

export function Notice({ children }: { children: React.ReactNode }) {
  return <p className="text-muted-foreground py-6 text-center text-sm text-pretty">{children}</p>
}
