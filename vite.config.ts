import { fileURLToPath } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  // Relative paths, so the build runs from any folder, GitHub Pages included.
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { port: 5190 },
  preview: { port: 5190 },
  // three.js is large and only loads with the globe.
  build: { chunkSizeWarningLimit: 2200 },
  test: { environment: "node" },
})
