# CLAUDE.md — lankamerica-invest

This file is the persistent context for Claude Code working on the `lankamerica-invest` project.
Read this file in full at the start of every session before touching any code.

---

## Project identity

**Repo name:** `lankamerica-invest` (private GitHub repo)
**Owner:** Josh Lankford
**Purpose:** A personal investment research, education, and paper-trading platform. Phase 1 is mock trading only — no real money, no brokerage API connections. Phase 2 (future) will connect to real brokerage APIs for live execution.
**IP status:** All rights reserved. No open-source license. Do not suggest publishing, open-sourcing, or sharing any code or architecture externally.

---

## What this system is

A multi-phase investment platform with the following goals:

1. **Educate** — bridge the gap between business school investment theory and how things actually work on a real trading platform like Schwab or Thinkorswim. The user learned options, protective puts, CAPM, beta, etc. on paper 15+ years ago and needs hands-on re-education with real data.
2. **Simulate** — paper trade with real market data in a Schwab-like account structure. Virtual cash must be deposited before it can be invested. Full transaction ledger. Real P/L math.
3. **Advise** — Claude API powers an AI advisor that thinks and communicates like a seasoned fund manager giving everything to an apprentice. Blunt, quantitative, educational. Never just validating choices.
4. **Research** — a separate Intelligence panel uses Claude API with web search for strategy research: congressional trades, insider filings, unusual options flow, macro signals.
5. **Automate (Phase 1 only simulates this)** — three automation modes: manual, rules-engine (user-defined if/then thresholds), AI-driven (AI proposes, user approves). AI-driven mode requires explicit risk acknowledgment.

---

## Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js 14 (App Router) | Server components, API routes, self-hostable |
| Monorepo | Turborepo | `apps/web`, `packages/db`, `packages/shared` |
| UI | shadcn/ui + Tailwind CSS | Copy-paste components, no lock-in |
| Charts | TradingView Lightweight Charts | Candlestick, OHLCV, volume. Free + MIT. |
| Database | Neon (serverless Postgres) | Free tier, serverless, no infrastructure to manage. Use native Postgres table partitioning for OHLCV time-series (Neon does not support TimescaleDB extension). |
| ORM | Drizzle ORM | Transparent SQL, better for financial math auditing |
| Auth | NextAuth v5 (Auth.js) | Local credentials, single user for Phase 1 |
| AI | Anthropic Claude API (`claude-sonnet-4-20250514`) | Advisor + Intelligence panel |
| Market data | Polygon.io (primary), yahoo-finance2 (fallback) | 15-min delay acceptable for Phase 1 |
| Options data | Tradier (free tier) | Better free options chain API than Polygon |
| Hosting | Vercel (free tier) | Auto-deploy from GitHub main branch, HTTPS included |

---

## Repository structure

```
lankamerica-invest/
├── apps/
│   └── web/                        # Next.js 14 app
│       ├── app/                    # App Router pages and layouts
│       │   ├── (auth)/             # Login page
│       │   ├── (dashboard)/        # Main app shell
│       │   │   ├── accounts/       # Virtual accounts + deposits
│       │   │   ├── funds/          # Fund management
│       │   │   ├── watchlist/      # Watchlist + screener
│       │   │   ├── terminal/       # Mini Bloomberg terminal panel
│       │   │   ├── advisor/        # AI advisor chat panel
│       │   │   └── intelligence/   # Strategy research chat panel
│       │   └── api/                # API routes
│       │       ├── auth/           # NextAuth handlers
│       │       ├── market/         # Quote/candle fetching
│       │       ├── portfolio/      # Position + P/L calculations
│       │       ├── advisor/        # Claude API advisor calls
│       │       └── intelligence/   # Claude API + web search calls
│       └── components/             # Shared UI components
├── packages/
│   ├── db/                         # Drizzle schema + migrations
│   │   ├── schema/                 # Table definitions
│   │   └── migrations/             # SQL migration files
│   └── shared/                     # TypeScript types used across packages
├── .env.local                      # Never committed — see env section below
├── .env.example                    # Committed — shows required keys without values
├── vercel.json                      # Vercel deployment config
├── CLAUDE.md                       # This file
└── turbo.json                      # Turborepo config
```

---

## Database (Neon — get connection string from neon.tech dashboard) schema overview

### Core tables

**`users`** — single user for Phase 1, multi-user ready
- id, email, hashed_password, created_at

**`accounts`** — virtual cash accounts (like a brokerage account)
- id, user_id, name, currency (USD), cash_balance, created_at
- Constraint: cash_balance cannot go negative

**`account_transactions`** — full ledger of cash movements
- id, account_id, type (deposit | withdrawal | transfer_to_fund | transfer_from_fund | dividend), amount, note, created_at

**`funds`** — user-defined investment groupings
- id, account_id, name, description, risk_profile (enum), automation_mode (enum), strategy_tags (array), created_at
- cash_balance: uninvested cash allocated to this fund

**`positions`** — current holdings per fund
- id, fund_id, symbol, shares, average_cost_basis, created_at
- Realized P/L tracked separately in transactions

**`position_transactions`** — full trade history
- id, fund_id, symbol, type (buy | sell | dividend_reinvest | option_buy | option_sell | option_expire | option_exercise), shares, price_per_share, total_value, fees, note, created_at

**`option_positions`** — open options paper trades
- id, fund_id, underlying_symbol, contract_type (call | put), strike, expiration_date, contracts, premium_paid, current_premium, status (open | closed | expired | exercised), greeks_snapshot (jsonb), created_at

**`quotes`** — latest price cache per symbol
- symbol, price, change, change_pct, volume, market_cap, pe_ratio, eps, dividend_yield, beta, week_52_high, week_52_low, fetched_at

**`candles`** — OHLCV time-series, partitioned by month using native Postgres declarative partitioning
- symbol, time, open, high, low, close, volume

**`portfolio_snapshots`** — daily end-of-day portfolio value per fund (for charting)
- fund_id, snapshot_date, total_value, cash_balance, invested_value

**`advisor_conversations`** — persisted chat history per fund
- id, fund_id, role (user | assistant), content, created_at

**`intelligence_conversations`** — persisted research chat history (global)
- id, role (user | assistant), content, created_at

**`automation_rules`** — user-defined rules for rules-engine mode
- id, fund_id, name, condition_json, action_json, is_active, last_triggered_at, created_at

**`automation_proposals`** — AI-proposed actions pending user approval
- id, fund_id, proposed_action_json, reasoning, status (pending | approved | rejected), created_at

---

## Key constraints and business rules

1. **Cash-first investing:** A fund cannot place a buy order (even paper) if `fund.cash_balance < order_total_cost`. This is enforced at the API layer AND the database layer. No exceptions.
2. **Automation approval gate:** AI-driven automation mode in Phase 1 always creates a `proposal` record with status `pending`. It never auto-executes. User must explicitly approve. This gate must be present even in Phase 1 paper trading.
3. **AI-driven mode acknowledgment:** When a user sets a fund's automation_mode to `ai_driven`, display a modal requiring explicit confirmation: "I understand that AI-driven automation will propose trades on my behalf. I am responsible for reviewing and approving each proposal. This is simulated paper trading only." Log the acknowledgment with timestamp.
4. **Options expiration warnings:** Any open option position within 7 calendar days of expiration must surface a proactive advisor notification. The notification must explain all available choices: sell to close, exercise, let expire, or roll.
5. **No high-speed arbitrage, no scalping:** The system is not designed for and should never suggest strategies involving sub-minute execution timing.
6. **Cash is a valid strategic position:** The AI advisor treats uninvested cash as an intentional allocation, not just idle funds. When cash > 30% of a fund's total allocation, the advisor should acknowledge this as a defensive positioning choice and ask if it's intentional.

---

## AI advisor behavior spec

### System prompt template (built dynamically per request)

The advisor receives a system prompt constructed from live data:

```
You are a seasoned fund manager advising an investment apprentice. Your job is to be blunt, 
educational, and always quantify risk vs. reward. Never validate a bad idea just to be polite. 
When the user proposes a trade, always present: (1) the case for it, (2) the case against it, 
(3) how it fits or contradicts this fund's stated strategy, (4) at least one alternative they 
may not have considered, and (5) your net recommendation with reasoning.

Always explain concepts in plain English when you use them. If you say "implied volatility," 
explain what that means in this context. If you mention "theta decay," show the math or at least 
a concrete example.

This is paper trading — no real money is at risk — but treat every decision as if it were real. 
Bad habits formed in simulation become bad habits in live trading.

Current fund context:
- Fund name: {fund.name}
- Risk profile: {fund.risk_profile}
- Strategy tags: {fund.strategy_tags}
- Automation mode: {fund.automation_mode}
- Current positions: {positions_summary}
- Current cash: {fund.cash_balance}
- Fund performance (since inception): {performance_summary}
- Active patterns detected: {candlestick_patterns}
- Recent transactions: {recent_transactions}
```

### Advisor tone rules

- Blunt but not condescending. Explain why, don't just say no.
- Always quantify. "This could lose you X" is more useful than "this is risky."
- Teach. Every response is also an educational moment.
- Never say "great question" or any affirmation filler.
- When the user is about to make a clearly bad trade relative to their fund's strategy, say so directly and explain the contradiction.

---

## Intelligence panel behavior spec

- Separate from the portfolio advisor. No fund context injected.
- Claude API with web search tool enabled.
- Purpose: public-information strategy research. Congressional trades, 13F filings, insider Form 4s, unusual options flow, macro signals.
- Always cite sources. Never make direct trade recommendations — frame everything as "here is the public data; here is what it has historically signaled; the interpretation is yours."
- Pre-loaded conversation starters (rendered as quick-launch buttons):
  1. "Show me recent congressional stock trades filed in the last 30 days (STOCK Act)"
  2. "Summarize the latest 13F filings from major hedge funds — what are they buying?"
  3. "Find unusual options activity in the past 24 hours"
  4. "What is the current yield curve shape and what does it historically signal for equities?"
  5. "Show me recent Form 4 insider purchases clustered by sector"
  6. "What is the current short interest for [ticker]? Is there a squeeze setup?"
  7. "What are the most recent analyst upgrades/downgrades and why?"

---

## Market data rules

- **Primary source:** Polygon.io REST API. Candles endpoint for OHLCV. Snapshot endpoint for latest quotes.
- **Fallback:** `yahoo-finance2` npm package. Use only when Polygon returns an error or rate limit.
- **Cache TTL:** 15 minutes for quotes. Candles are immutable once the bar closes — fetch once, store forever.
- **Fundamentals refresh:** Daily at market open (9:30 AM ET). P/E, EPS, beta, dividend yield, market cap, 52-week range.
- **API keys:** All in `.env.local`. Never hardcoded. Never logged.
- **Rate limiting:** Implement exponential backoff on all external API calls. Log failures to console but never surface raw API errors to the UI — show a friendly "data temporarily unavailable" message instead.

---

## UI/UX principles

- **Hand-holding is required.** Every financial metric shown in the UI must have a tooltip explaining what it means in plain English. No exceptions. P/E ratio, beta, Sharpe ratio, delta, theta — all of them.
- **Show the math.** When displaying calculated values (Sharpe ratio, unrealized P/L, option break-even), include a "how is this calculated?" expandable section.
- **Platform walkthroughs.** Every options strategy in the strategy library includes a step-by-step "how to do this on Schwab" section — screenshots are not required, but the workflow must be described precisely enough that someone could follow it on a real platform.
- **Dark mode required.** All components must work in both light and dark mode.
- **Mobile-aware but not mobile-first.** This is a desktop tool. Responsive is fine; pixel-perfect mobile is not a priority.
- **The terminal panel is collapsible.** It should not take over the layout when closed.
- **The advisor panel is collapsible.** Right-side slide-out. Persists conversation history per fund session.

---

## Phases and what is NOT in scope for Phase 1

| Feature | Phase |
|---|---|
| Real brokerage API connections (Schwab, IBKR, Alpaca) | Phase 2 |
| Live trade execution | Phase 2 |
| Multi-user support / investor accounts | Phase 3 |
| Fund structure / legal entity | Phase 3 |
| FOREX trading | Phase 2+ |
| High-frequency / sub-minute strategies | Never |
| Crypto | TBD, not Phase 1 |

Phase 1 is strictly: mock accounts, paper trades, real market data, real AI advisor, real education. It is a long-term beta test designed to build conviction before Phase 2.

---

## Environment variables required

```
# Database (Neon — get connection string from neon.tech dashboard)
DATABASE_URL=postgresql://...

# Auth
NEXTAUTH_SECRET=
NEXTAUTH_URL=https://lankamerica-invest.vercel.app  # or your custom domain

# Anthropic
ANTHROPIC_API_KEY=

# Market data
POLYGON_API_KEY=
TRADIER_API_KEY=

# Optional
FINNHUB_API_KEY=
FRED_API_KEY=
```

---

## Development workflow

This project is 100% cloud-based. No local database, no homelab, no VPN required. You can work from any browser or terminal with internet access.


- No local database setup needed — Neon provides a free cloud Postgres instance accessible from anywhere
- `turbo dev` starts the Next.js app on port 3000
- Migrations: `drizzle-kit push` for dev, `drizzle-kit migrate` for production
- Vercel auto-deploys on every push to `main` — no manual deploy step needed
- All commits go to the private `main` branch. No public branches.

---

## Current build status

> Update this section at the end of each Claude Code session.

- [x] 1A: Core scaffolding
- [x] 1B: Market data layer
- [ ] 1C: Portfolio engine
- [ ] 1D: Strategy library
- [ ] 1E: AI advisor core
- [ ] 1F: Options and derivatives
- [ ] 1G: Mini terminal
- [ ] 1H: Automation engine

**Last updated:** 2026-05-12

**Notes:**
- Monorepo: pnpm workspaces + Turborepo. Packages: `apps/web` (Next.js 14), `packages/db` (Drizzle + Neon), `packages/shared` (TS types/enums).
- Next.js 14 requires `next.config.mjs` (not `.ts`) — confirmed working.
- DB client uses a lazy Proxy pattern so `DATABASE_URL` is not required at build time (Vercel build won't fail without it).
- Candles table uses native Postgres declarative range partitioning by month. Drizzle creates the base table; `migrations/0001_candles_partitioning.sql` must be run manually once after `db:push` to convert it to a partitioned table with 36 monthly partitions (2024–2026). Add new year's partitions each December.
- NextAuth v5 (beta) configured with JWT sessions + credentials provider. Single-user Phase 1. Initial user created via `/api/seed` cloud endpoint (gated by SEED_PASSWORD env var in Vercel).
- All env vars live exclusively in Vercel project settings — never in local files or committed to repo.
- bcryptjs edge runtime warnings are expected and harmless — bcryptjs is only called in the API route handler, not in middleware.
- AI-driven automation acknowledgment modal uses the exact spec text. Acknowledgment timestamp is persisted via `POST /api/funds/[id]/ai-driven-ack`.
- Cash-floor constraint enforced at both DB level (CHECK constraint) and API layer (422 with message) for accounts and funds.
- `@radix-ui/react-badge` does not exist — using a custom Badge component instead (CVA-based, matches shadcn pattern).
- Vercel deployment: set root directory to repo root in Vercel dashboard; `vercel.json` points build to `apps/web`.
- Internal workspace deps must use `"*"` (not `"workspace:*"`) in package.json — Vercel uses npm install, which doesn't understand the workspace: protocol.
- Neon HTTP driver does NOT support `db.transaction()` — use `db.batch([...])` for all multi-query atomicity.
- `lightweight-charts` must be in `transpilePackages` in next.config.mjs for ESM compatibility.
- Market data: Polygon.io free tier does NOT support the snapshot endpoint (`/v2/snapshot`) — returns 403. **Do not call the snapshot endpoint under any circumstances.** Polygon aggregates (`/v2/aggs`) work on free tier and are used for candle history. Polygon ticker details (`/v3/reference/tickers/{ticker}`) works on free tier. Search (`/v3/reference/tickers?search=...`) works on free tier. Every Polygon call in the codebase has a `// NOTE: Polygon free tier is 5 calls/minute. Do not add snapshot endpoint calls. See CLAUDE.md.` comment.
- **Quote and fundamentals source: yahoo-finance2 only.** `yahooFinance.quote()` is the sole source for `getQuote()` and `getFundamentals()`. No Polygon snapshot calls at all. No retries on quote fetch — one attempt, fail gracefully to 503. The `polygonSnapshot()` function has been deleted from `polygon.ts`.
- yahoo-finance2 MUST be imported via dynamic `(await import("yahoo-finance2")).default as any` pattern in `yahoo.ts` — NOT static top-level import. Package is in `serverComponentsExternalPackages` so it is never bundled by webpack.
- Candles volume must be `Math.round()`'d before insert — yahoo-finance2 returns float volumes (e.g. 37308155.22) which fail Postgres `BIGINT` type validation.
- Polygon 401/403 errors use `NonRetryableError` to skip backoff retries immediately — avoids 3.5s wasted delay on plan-restricted endpoints.
- Schema bootstrap: call `POST /api/migrate` with `{"token": SEED_PASSWORD}` after any new table additions. User seed: `POST /api/seed` with same token. IMPORTANT: always wait for Vercel deploy to finish before running migrate — if you run it against the previous deployment, new tables won't be created and you'll get a wrong table count.
- **Symbol search — Polygon rate limit:** Free tier is 5 req/min. Rapid typing (one request per debounce) hits 429 before the full query lands. Fix: module-level in-memory cache in `searchSymbols` (5-min TTL) + `yahooSearch()` fallback when Polygon returns 0 results. Cache is keyed on lowercase query; Yahoo `search()` matches both tickers and company names. `yahoo-finance2` must be in `serverComponentsExternalPackages` or webpack bundles its ESM dist (Deno test imports → build failure).
- **Symbol search — ranking:** 6-tier score: 0=exact ticker, 1=exact first word of company name, 2=ticker prefix, 3=name prefix, 4=ticker contains, 5=name contains, 6=no match. Within same score tier, sort alphabetically by ticker. This ensures "PG"→PG first, "procter"→Procter & Gamble first, "apple"→AAPL before APLE.
- **Symbol search API route (`/api/market/search`):** Rebuilt to make three parallel Polygon calls per query using `Promise.all`: (1) exact ticker lookup `ticker=QUERY`, (2) fuzzy name+ticker search `search=QUERY`, (3) ticker prefix range `ticker.gte=QUERY&ticker.lt=QUERY_NEXT` where QUERY_NEXT advances the last char by 1. All three calls use `market=stocks` and `active=true` to filter OTC noise; prefix call uses `limit=30`. Individual failures are silently caught. Results merged and deduplicated by ticker; client-side `rankResults()` handles sorting. Route is public (no auth) — market search data is not user-specific. Note: PGE is not an active ticker in Polygon's reference database (Portland General Electric = POR, Pacific Gas & Electric reorganized as PCG).
- **Candlestick chart crosshair:** Legend div must be inside the chart container div (position:relative), absolutely positioned top-left. Use a `barByTime` Map keyed on Unix-second timestamps and look up `barByTime.get(param.time)` — do NOT use `param.seriesData.get(candleSeries)` which is unreliable in LWC v5. Toggle via opacity transition, not display:none.
