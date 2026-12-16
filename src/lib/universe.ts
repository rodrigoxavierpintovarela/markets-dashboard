/** Every list the app ships with. Index, sector and asset rows use the US-listed funds that track them. */

export type Country = {
  id: string
  /** ISO 3166 numeric code, which is how the map names its countries. */
  iso: string
  name: string
  index: string
  symbol: string
  lat: number
  lng: number
  /** Sample figures: yields by maturity and yearly economic numbers, in percent. */
  yields: Record<string, number>
  economy: { growth: number; inflation: number; rate: number; unemployment: number }
}

export const COUNTRIES: Country[] = [
  { id: "US", iso: "840", name: "United States", index: "S&P 500", symbol: "SPY", lat: 39, lng: -96, yields: { "3M": 5.3, "6M": 5.2, "2Y": 4.75, "5Y": 4.45, "10Y": 4.42, "30Y": 4.55 }, economy: { growth: 2.5, inflation: 3.2, rate: 5.5, unemployment: 3.9 } },
  { id: "BR", iso: "076", name: "Brazil", index: "MSCI Brazil", symbol: "EWZ", lat: -10, lng: -53, yields: { "3M": 10.5, "6M": 10.4, "2Y": 10.2, "5Y": 10.5, "10Y": 10.8, "30Y": 11 }, economy: { growth: 2.9, inflation: 4.5, rate: 10.75, unemployment: 7.8 } },
  { id: "GB", iso: "826", name: "United Kingdom", index: "MSCI UK", symbol: "EWU", lat: 54, lng: -3, yields: { "3M": 5.1, "6M": 4.8, "2Y": 4.25, "5Y": 3.9, "10Y": 4.05, "30Y": 4.2 }, economy: { growth: 0.1, inflation: 3.4, rate: 5.25, unemployment: 4.2 } },
  { id: "DE", iso: "276", name: "Germany", index: "MSCI Germany", symbol: "EWG", lat: 51, lng: 10, yields: { "3M": 3.5, "6M": 3.2, "2Y": 2.85, "5Y": 2.5, "10Y": 2.45, "30Y": 2.6 }, economy: { growth: -0.3, inflation: 2.2, rate: 4.5, unemployment: 5.9 } },
  { id: "IN", iso: "356", name: "India", index: "MSCI India", symbol: "INDA", lat: 22, lng: 79, yields: { "3M": 6.8, "6M": 6.9, "2Y": 7.05, "5Y": 7.1, "10Y": 7.15, "30Y": 7.2 }, economy: { growth: 7.3, inflation: 5.1, rate: 6.5, unemployment: 7.1 } },
  { id: "CN", iso: "156", name: "China", index: "FTSE China 50", symbol: "FXI", lat: 35, lng: 103, yields: { "3M": 1.8, "6M": 1.9, "2Y": 2.1, "5Y": 2.2, "10Y": 2.35, "30Y": 2.5 }, economy: { growth: 5.2, inflation: -0.8, rate: 3.45, unemployment: 5.1 } },
  { id: "JP", iso: "392", name: "Japan", index: "MSCI Japan", symbol: "EWJ", lat: 37, lng: 138, yields: { "3M": 0.05, "6M": 0.1, "2Y": 0.15, "5Y": 0.4, "10Y": 0.85, "30Y": 1.5 }, economy: { growth: 1, inflation: 2.8, rate: -0.1, unemployment: 2.6 } },
]

/** `weight` is the rough share of each sector in the S&P 500, in percent. It sets the size of the tile. */
export const SECTORS = [
  { name: "Technology", symbol: "XLK", weight: 32 },
  { name: "Health care", symbol: "XLV", weight: 13 },
  { name: "Financials", symbol: "XLF", weight: 13 },
  { name: "Consumer discretionary", symbol: "XLY", weight: 10 },
  { name: "Communication", symbol: "XLC", weight: 9 },
  { name: "Industrials", symbol: "XLI", weight: 8 },
  { name: "Energy", symbol: "XLE", weight: 4 },
  { name: "Staples", symbol: "XLP", weight: 4 },
  { name: "Utilities", symbol: "XLU", weight: 3 },
  { name: "Real estate", symbol: "XLRE", weight: 2 },
  { name: "Materials", symbol: "XLB", weight: 2 },
]

export const ASSETS = [
  { name: "S&P 500", symbol: "SPY", type: "Shares" },
  { name: "Nasdaq 100", symbol: "QQQ", type: "Shares" },
  { name: "Russell 2000", symbol: "IWM", type: "Shares" },
  { name: "Treasuries, over 20 years", symbol: "TLT", type: "Bonds" },
  { name: "Treasuries, 7 to 10 years", symbol: "IEF", type: "Bonds" },
  { name: "High-yield company bonds", symbol: "HYG", type: "Bonds" },
  { name: "Gold", symbol: "GLD", type: "Commodities" },
  { name: "Silver", symbol: "SLV", type: "Commodities" },
  { name: "Crude oil", symbol: "USO", type: "Commodities" },
  { name: "Copper", symbol: "CPER", type: "Commodities" },
  { name: "Uranium", symbol: "URA", type: "Commodities" },
  { name: "US dollar index", symbol: "UUP", type: "Currencies" },
  { name: "Euro", symbol: "FXE", type: "Currencies" },
  { name: "Bitcoin", symbol: "IBIT", type: "Currencies" },
]

export const THEMES = [
  { name: "Artificial intelligence", symbols: ["NVDA", "MSFT", "GOOGL", "AMD"] },
  { name: "Chips", symbols: ["NVDA", "TSM", "AVGO", "AMD"] },
  { name: "Cloud", symbols: ["AMZN", "MSFT", "GOOGL", "CRM"] },
  { name: "Cybersecurity", symbols: ["CRWD", "PANW", "ZS", "FTNT"] },
  { name: "Weight-loss drugs", symbols: ["LLY", "NVO", "AMGN", "VKTX"] },
  { name: "Biotech", symbols: ["MRNA", "CRSP", "BEAM", "NTLA"] },
  { name: "Payments", symbols: ["V", "MA", "XYZ", "PYPL"] },
  { name: "Online advertising", symbols: ["META", "GOOGL", "TTD", "APP"] },
  { name: "Defence", symbols: ["LMT", "RTX", "NOC", "GD"] },
  { name: "Electric cars", symbols: ["TSLA", "RIVN", "LI", "NIO"] },
  { name: "Clean energy", symbols: ["ENPH", "FSLR", "NEE", "SEDG"] },
  { name: "Luxury", symbols: ["RL", "TPR", "EL", "CPRI"] },
]

const COMPANIES: Record<string, string> = {
  AAPL: "Apple", MSFT: "Microsoft", NVDA: "NVIDIA", GOOGL: "Alphabet", AMZN: "Amazon", TSLA: "Tesla", META: "Meta", JPM: "JPMorgan Chase",
  AMD: "AMD", TSM: "TSMC", AVGO: "Broadcom", CRM: "Salesforce", CRWD: "CrowdStrike", PANW: "Palo Alto Networks", ZS: "Zscaler", FTNT: "Fortinet",
  LLY: "Eli Lilly", NVO: "Novo Nordisk", AMGN: "Amgen", VKTX: "Viking Therapeutics", MRNA: "Moderna", CRSP: "CRISPR Therapeutics", BEAM: "Beam Therapeutics", NTLA: "Intellia",
  V: "Visa", MA: "Mastercard", XYZ: "Block", PYPL: "PayPal", TTD: "The Trade Desk", APP: "AppLovin", LMT: "Lockheed Martin", RTX: "RTX", NOC: "Northrop Grumman", GD: "General Dynamics",
  RIVN: "Rivian", LI: "Li Auto", NIO: "NIO", ENPH: "Enphase", FSLR: "First Solar", NEE: "NextEra Energy", SEDG: "SolarEdge", RL: "Ralph Lauren", TPR: "Tapestry", EL: "Estée Lauder", CPRI: "Capri Holdings",
}

/** Every symbol the app knows, with the name people would look for. Companies come first. */
export const NAMES = new Map<string, string>([
  ...Object.entries(COMPANIES),
  ...ASSETS.map((a) => [a.symbol, a.name] as const),
  ...SECTORS.map((s) => [s.symbol, `${s.name} sector`] as const),
  ...COUNTRIES.filter((c) => c.symbol !== "SPY").map((c) => [c.symbol, `${c.index}, ${c.name}`] as const),
])
export const isCompany = (symbol: string) => symbol in COMPANIES
/** Funds and bonds have no analyst targets. Unknown symbols might. */
export const isFund = (symbol: string) => NAMES.has(symbol) && !isCompany(symbol)

export const FIRST_WATCHLIST = ["AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "TSLA", "META", "JPM"]
/** An invented portfolio, so the page has something to show. */
export const SAMPLE_HOLDINGS = [
  { symbol: "META", shares: 11, cost: 410 },
  { symbol: "JPM", shares: 22, cost: 165 },
  { symbol: "GOOGL", shares: 16, cost: 178 },
  { symbol: "AMD", shares: 35, cost: 98 },
  { symbol: "TSLA", shares: 14, cost: 230 },
]
export const SAMPLE_CASH = 3100
