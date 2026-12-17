# Markets dashboard

World markets in one place: a 3D globe, sectors, a watchlist with technical indicators, news and a portfolio.

![Markets](docs/markets.png)

- **Markets.** A globe coloured by each country's shares, a sector heatmap, asset classes and investment themes, over any period from one day to five years.
- **Symbol pages.** Price as a line or candles, moving averages, Bollinger bands, RSI and MACD, each explained in a sentence. Analyst price targets, ratings and news. Any symbol can be divided by another to compare them.
- **Watchlist and portfolio.** Your own lists, kept in your browser.

| Symbol page | Portfolio |
| --- | --- |
| ![Symbol page](docs/symbol.png) | ![Portfolio](docs/portfolio.png) |

On a phone:

<img src="docs/phone.png" alt="Markets dashboard on a phone" width="300">

## Run it

You need [Node.js](https://nodejs.org) 24 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5190. **The app starts with sample data: every price, target and news item is invented.** Nothing here is investment advice.

Other commands: `npm run build` makes the files to publish in `dist/`, and `npm test` runs the tests.

## Use real prices

1. Get a free key from [Finnhub](https://finnhub.io) for prices, ratings and news, and one from [Alpha Vantage](https://www.alphavantage.co) for price history.
2. Copy `.env.example` to `.env` and paste the keys in.
3. Run `npm run dev` again.

The free plans have limits. Alpha Vantage allows 25 requests a day and gives the last 100 trading days, so longer periods show a dash. Finnhub sells analyst price targets in a paid plan. Bond yields and economic figures by country stay sample figures, and say so.

A build made with your keys contains them, so keep it on your own computer.

## Built with

React, Vite, TypeScript, Tailwind CSS, shadcn/ui, Three.js with react-globe.gl, TanStack Query, cmdk, Sonner and Lucide.

- Charts: [TradingView Lightweight Charts™](https://www.tradingview.com/), Copyright © TradingView, Inc., under the Apache License 2.0.
- Map shapes: [Natural Earth](https://www.naturalearthdata.com), through world-atlas.
- Typeface: Hanken Grotesk, under the SIL Open Font License.

## Who built it

A personal project.

## Licence

[MIT](LICENSE). You can reuse the code if you keep the copyright notice.
