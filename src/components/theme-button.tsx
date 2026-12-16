import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toggleTheme, useTheme } from "@/lib/theme"

export function ThemeButton() {
  const theme = useTheme()
  return (
    <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={theme === "dark" ? "Use the light theme" : "Use the dark theme"}>
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  )
}
