import { Toaster as Sonner } from "sonner"
import { useTheme } from "@/lib/theme"

export function Toaster() {
  const theme = useTheme()
  return (
    <Sonner
      theme={theme}
      position="top-center"
      toastOptions={{ classNames: { actionButton: "bg-foreground! text-background! h-8! px-3! font-medium!" } }}
      offset={{ top: "calc(env(safe-area-inset-top) + 16px)" }}
      style={{ "--normal-bg": "var(--popover)", "--normal-text": "var(--foreground)", "--normal-border": "var(--border)", "--border-radius": "12px", fontFamily: "inherit" } as React.CSSProperties}
    />
  )
}
