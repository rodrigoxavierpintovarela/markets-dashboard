/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FINNHUB_KEY?: string
  readonly VITE_ALPHA_VANTAGE_KEY?: string
  readonly VITE_ALPHA_VANTAGE_FULL?: string
}

declare module "world-atlas/countries-110m.json" {
  const topology: import("topojson-specification").Topology
  export default topology
}
