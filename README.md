# Ledger — revenue analytics for subscription teams

A working analytics dashboard: recurring revenue, revenue movement, plan and region filters, and an account book you can search and sort. React, TypeScript and Vite, with the charts drawn by hand in SVG — no chart library, no UI kit.

**Live demo:** https://ledger-dashboard-xi.vercel.app

## What it does

- **Headline metrics** — MRR, active accounts, MRR churn (30-day) and ARPA, each compared with the period before it.
- **Recurring revenue chart** — daily MRR for the selected range, with a hover crosshair and arrow-key navigation. The same numbers are available as a table under the chart.
- **Revenue movement** — monthly new, expansion and churned MRR for the trailing 12 months, stacked above and below the zero line.
- **Filters that actually filter** — date range, plan (multi-select) and region drive every number on the page, including the account table.
- **Account table** — search across name, owner, plan and region; sort by account, MRR, seats or start date; 175 rows with a designed empty state when a search returns nothing.
- **Light and dark theme** — set on `<html data-theme>` before the first paint, so there is no flash and no layout shift; the choice is remembered.
- **Accessible** — skip link, real `<table>` semantics with `aria-sort`, `aria-pressed` on the filter toggles, visible focus rings, `prefers-reduced-motion` respected, and every chart mirrored by a data table.
- **Responsive** — checked at 1440, 768 and 390 px with no horizontal overflow.

## Stack

React 18 · TypeScript (strict) · Vite 6 · hand-written SVG · plain CSS custom properties · Vitest.

## Architecture

```
src/
  lib/
    dataset.ts     deterministic sample data: accounts with start, expansion and churn events
    analytics.ts   pure selectors — revenueSeries, monthlyMovements, computeKpis, accountRows
    format.ts      currency, percent and axis helpers
  hooks/
    useTheme.ts        theme on <html data-theme>, persisted in localStorage
    useDashboardData.ts defers the data pass off the first paint
    useElementWidth.ts charts measure their container instead of scaling a fixed viewBox
  components/      one component per block; charts own their SVG geometry
```

Two decisions worth knowing:

1. **`mrrOn(account, date)` is the only place revenue is computed.** Every chart, KPI and table row derives from it, so the numbers always add up: the MRR line is the sum of the accounts that were live that day, and a churned account drops to zero on its cancellation date.
2. **The charts measure themselves.** A fixed `viewBox` scaled down to a phone width makes axis labels unreadable, so each chart reads its container width with a `ResizeObserver` and draws at that size.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check, then production build
npm run preview    # serve the production build on :4173
npm test           # analytics unit tests
```

`npm run screenshots` regenerates the images in `docs/` from a running preview (needs Chrome; set `CHROME_PATH` if it is not at the default location).

## Screenshots

| Desktop | Dark |
| --- | --- |
| ![Desktop, light theme](docs/desktop-light.png) | ![Desktop, dark theme](docs/desktop-dark.png) |

![Phone layout](docs/mobile.png)

## About the data

The account book is synthetic. It is generated from a fixed seed (mulberry32) so every build shows the same 175 accounts and the same 24 months of history: plausible names, plans, seats, expansions and churn dates, with MRR derived from the events rather than typed in. Nothing here is a real customer, and no backend is involved — the app is a front end only.
