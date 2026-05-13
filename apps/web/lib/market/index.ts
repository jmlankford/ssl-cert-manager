import { db, quotes, candles } from "@lankamerica/db"
import { eq, asc } from "drizzle-orm"
import { sql } from "drizzle-orm"
// NOTE: Polygon free tier is 5 calls/minute. Do not add snapshot endpoint calls. See CLAUDE.md.
import { polygonAggregates, polygonSearch } from "./polygon"
import { yahooQuote, yahooHistory, yahooSearch } from "./yahoo"

export interface QuoteData {
  symbol: string
  price: number
  change: number
  changePct: number
  volume: number
  marketCap: number | null
  peRatio: number | null
  eps: number | null
  dividendYield: number | null
  beta: number | null
  week52High: number | null
  week52Low: number | null
  fetchedAt: string
}

export interface CandleBar {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface SearchResult {
  ticker: string
  name: string
  exchange: string
}

function numOrNull(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined) return null
  const n = typeof val === "string" ? parseFloat(val) : val
  return isNaN(n) ? null : n
}

function numOrZero(val: string | number | null | undefined): number {
  return numOrNull(val) ?? 0
}

function toYYYYMMDD(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function subDays(d: Date, days: number): Date {
  const r = new Date(d)
  r.setDate(r.getDate() - days)
  return r
}

const QUOTE_TTL_MS = 15 * 60 * 1000

export async function getQuote(symbol: string): Promise<QuoteData> {
  const cached = await db
    .select()
    .from(quotes)
    .where(eq(quotes.symbol, symbol))
    .limit(1)

  if (cached.length > 0) {
    const row = cached[0]
    const age = Date.now() - new Date(row.fetchedAt).getTime()
    if (age < QUOTE_TTL_MS) {
      return {
        symbol: row.symbol,
        price: numOrZero(row.price),
        change: numOrZero(row.change),
        changePct: numOrZero(row.changePct),
        volume: numOrZero(row.volume),
        marketCap: numOrNull(row.marketCap),
        peRatio: numOrNull(row.peRatio),
        eps: numOrNull(row.eps),
        dividendYield: numOrNull(row.dividendYield),
        beta: numOrNull(row.beta),
        week52High: numOrNull(row.week52High),
        week52Low: numOrNull(row.week52Low),
        fetchedAt: row.fetchedAt.toISOString(),
      }
    }
  }

  // Price source: Polygon aggregates (free tier). Fetch last 5 trading days;
  // use latest close as price. No snapshot endpoint — that is paywalled (403).
  // NOTE: Polygon free tier is 5 calls/minute. Do not add snapshot endpoint calls. See CLAUDE.md.
  let price = 0, change = 0, changePct = 0, volume: number | null = null
  let marketCap: number | null = null
  let peRatio: number | null = null, eps: number | null = null
  let dividendYield: number | null = null, beta: number | null = null
  let week52High: number | null = null, week52Low: number | null = null

  const from = toYYYYMMDD(subDays(new Date(), 5))
  const to = toYYYYMMDD(new Date())
  const agg = await polygonAggregates(symbol, from, to, "day")
  if (!agg.results || agg.results.length === 0) throw new Error("DATA_UNAVAILABLE")
  const latest = agg.results[agg.results.length - 1]
  const prev = agg.results.length > 1 ? agg.results[agg.results.length - 2] : null
  price = latest.c
  volume = Math.round(latest.v)
  if (prev && prev.c > 0) {
    change = parseFloat((latest.c - prev.c).toFixed(4))
    changePct = parseFloat(((latest.c - prev.c) / prev.c * 100).toFixed(4))
  }

  // Fundamentals: Yahoo best-effort (blocked on Vercel IPs — non-fatal).
  // If Yahoo throws, we still return the Polygon price.
  try {
    const yq = await yahooQuote(symbol)
    marketCap = yq.marketCap
    peRatio = yq.peRatio
    eps = yq.eps
    dividendYield = yq.dividendYield
    beta = yq.beta
    week52High = yq.week52High
    week52Low = yq.week52Low
  } catch {
    // Yahoo quote is frequently blocked on Vercel server IPs — not fatal
  }

  await db
    .insert(quotes)
    .values({
      symbol,
      price: String(price),
      change: String(change),
      changePct: String(changePct),
      volume: volume ?? 0,
      marketCap: marketCap !== null ? String(marketCap) : null,
      peRatio: peRatio !== null ? String(peRatio) : null,
      eps: eps !== null ? String(eps) : null,
      dividendYield: dividendYield !== null ? String(dividendYield) : null,
      beta: beta !== null ? String(beta) : null,
      week52High: week52High !== null ? String(week52High) : null,
      week52Low: week52Low !== null ? String(week52Low) : null,
      fetchedAt: sql`now()`,
    })
    .onConflictDoUpdate({
      target: quotes.symbol,
      set: {
        price: String(price),
        change: String(change),
        changePct: String(changePct),
        volume: volume ?? 0,
        marketCap: marketCap !== null ? String(marketCap) : null,
        peRatio: peRatio !== null ? String(peRatio) : null,
        eps: eps !== null ? String(eps) : null,
        dividendYield: dividendYield !== null ? String(dividendYield) : null,
        beta: beta !== null ? String(beta) : null,
        week52High: week52High !== null ? String(week52High) : null,
        week52Low: week52Low !== null ? String(week52Low) : null,
        fetchedAt: sql`now()`,
      },
    })

  return {
    symbol,
    price,
    change,
    changePct,
    volume: volume ?? 0,
    marketCap,
    peRatio,
    eps,
    dividendYield,
    beta,
    week52High,
    week52Low,
    fetchedAt: new Date().toISOString(),
  }
}

export async function getCandles(symbol: string, timeframe: "1D" | "1W" | "1M"): Promise<CandleBar[]> {
  const timespanMap: Record<"1D" | "1W" | "1M", "day" | "week" | "month"> = {
    "1D": "day",
    "1W": "week",
    "1M": "month",
  }
  const timespan = timespanMap[timeframe]

  const existing = await db
    .select()
    .from(candles)
    .where(eq(candles.symbol, symbol))
    .orderBy(asc(candles.time))

  const today = new Date()
  const yesterday = subDays(today, 1)

  let fetchFrom: Date
  const fetchTo = yesterday

  if (existing.length === 0) {
    fetchFrom = subDays(today, 365 * 2)
  } else {
    const lastDate = new Date(existing[existing.length - 1].time)
    fetchFrom = new Date(lastDate)
    fetchFrom.setDate(fetchFrom.getDate() + 1)

    if (fetchFrom >= yesterday) {
      return existing.map((c) => ({
        time: Math.floor(new Date(c.time).getTime() / 1000),
        open: numOrZero(c.open),
        high: numOrZero(c.high),
        low: numOrZero(c.low),
        close: numOrZero(c.close),
        volume: numOrZero(c.volume),
      }))
    }
  }

  const fromStr = toYYYYMMDD(fetchFrom)
  const toStr = toYYYYMMDD(fetchTo)

  let newBars: Array<{ time: Date; open: number; high: number; low: number; close: number; volume: number }> = []

  try {
    // NOTE: Polygon free tier is 5 calls/minute. Do not add snapshot endpoint calls. See CLAUDE.md.
    const resp = await polygonAggregates(symbol, fromStr, toStr, timespan)
    if (resp.results && resp.results.length > 0) {
      newBars = resp.results.map((bar) => ({
        time: new Date(bar.t),
        open: bar.o,
        high: bar.h,
        low: bar.l,
        close: bar.c,
        volume: bar.v,
      }))
    }
  } catch {
    try {
      newBars = await yahooHistory(symbol, fetchFrom, fetchTo)
    } catch {
      // return what we have cached
    }
  }

  if (newBars.length > 0) {
    await db
      .insert(candles)
      .values(
        newBars.map((b) => ({
          symbol,
          time: b.time,
          open: String(b.open),
          high: String(b.high),
          low: String(b.low),
          close: String(b.close),
          volume: b.volume,
        }))
      )
      .onConflictDoNothing()
  }

  const all = await db
    .select()
    .from(candles)
    .where(eq(candles.symbol, symbol))
    .orderBy(asc(candles.time))

  return all.map((c) => ({
    time: Math.floor(new Date(c.time).getTime() / 1000),
    open: numOrZero(c.open),
    high: numOrZero(c.high),
    low: numOrZero(c.low),
    close: numOrZero(c.close),
    volume: numOrZero(c.volume),
  }))
}

// Module-level cache: survives multiple requests hitting the same function instance,
// reducing Polygon 429s caused by rapid keystroke searches on the free tier (5 req/min).
const searchCache = new Map<string, { results: SearchResult[]; expiresAt: number }>()
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000

export async function searchSymbols(query: string): Promise<SearchResult[]> {
  const key = query.toLowerCase().trim()
  const cached = searchCache.get(key)
  if (cached && Date.now() < cached.expiresAt) return cached.results

  let results: SearchResult[] = []

  // NOTE: Polygon free tier is 5 calls/minute. Do not add snapshot endpoint calls. See CLAUDE.md.
  try {
    const resp = await polygonSearch(query)
    if (resp.results && resp.results.length > 0) {
      results = resp.results.map((r) => ({
        ticker: r.ticker,
        name: r.name,
        exchange: r.primary_exchange,
      }))
    }
  } catch (err) {
    console.error(`[searchSymbols] Polygon failed for "${query}":`, err instanceof Error ? err.message : err)
  }

  if (results.length === 0) {
    try {
      const yahooResults = await yahooSearch(query)
      results = yahooResults
      console.log(`[searchSymbols] Yahoo fallback OK for "${query}": ${results.length} results`)
    } catch (yErr) {
      console.error(`[searchSymbols] Yahoo fallback failed for "${query}":`, yErr instanceof Error ? yErr.message : yErr)
    }
  }

  if (results.length > 0) {
    searchCache.set(key, { results, expiresAt: Date.now() + SEARCH_CACHE_TTL_MS })
  }
  return results
}

const FUNDAMENTALS_TTL_MS = 24 * 60 * 60 * 1000

export async function getFundamentals(symbol: string): Promise<QuoteData> {
  const cached = await db
    .select()
    .from(quotes)
    .where(eq(quotes.symbol, symbol))
    .limit(1)

  if (cached.length > 0) {
    const row = cached[0]
    const age = Date.now() - new Date(row.fetchedAt).getTime()
    if (age < FUNDAMENTALS_TTL_MS) {
      return {
        symbol: row.symbol,
        price: numOrZero(row.price),
        change: numOrZero(row.change),
        changePct: numOrZero(row.changePct),
        volume: numOrZero(row.volume),
        marketCap: numOrNull(row.marketCap),
        peRatio: numOrNull(row.peRatio),
        eps: numOrNull(row.eps),
        dividendYield: numOrNull(row.dividendYield),
        beta: numOrNull(row.beta),
        week52High: numOrNull(row.week52High),
        week52Low: numOrNull(row.week52Low),
        fetchedAt: row.fetchedAt.toISOString(),
      }
    }
  }

  // Price source: Polygon aggregates (free tier). No snapshot endpoint — paywalled (403).
  // NOTE: Polygon free tier is 5 calls/minute. Do not add snapshot endpoint calls. See CLAUDE.md.
  let price = 0, change = 0, changePct = 0, volume: number | null = null
  let marketCap: number | null = null
  let peRatio: number | null = null, eps: number | null = null
  let dividendYield: number | null = null, beta: number | null = null
  let week52High: number | null = null, week52Low: number | null = null

  const from = toYYYYMMDD(subDays(new Date(), 5))
  const to = toYYYYMMDD(new Date())
  const agg = await polygonAggregates(symbol, from, to, "day")
  if (!agg.results || agg.results.length === 0) throw new Error("DATA_UNAVAILABLE")
  const latest = agg.results[agg.results.length - 1]
  const prev = agg.results.length > 1 ? agg.results[agg.results.length - 2] : null
  price = latest.c
  volume = Math.round(latest.v)
  if (prev && prev.c > 0) {
    change = parseFloat((latest.c - prev.c).toFixed(4))
    changePct = parseFloat(((latest.c - prev.c) / prev.c * 100).toFixed(4))
  }

  // Fundamentals: Yahoo best-effort (blocked on Vercel IPs — non-fatal).
  try {
    const yq = await yahooQuote(symbol)
    marketCap = yq.marketCap
    peRatio = yq.peRatio
    eps = yq.eps
    dividendYield = yq.dividendYield
    beta = yq.beta
    week52High = yq.week52High
    week52Low = yq.week52Low
  } catch {
    // Yahoo quote is frequently blocked on Vercel server IPs — not fatal
  }

  const merged = {
    price,
    change,
    changePct,
    volume,
    marketCap,
    peRatio,
    eps,
    dividendYield,
    beta,
    week52High,
    week52Low,
  }

  await db
    .insert(quotes)
    .values({
      symbol,
      price: String(merged.price),
      change: String(merged.change),
      changePct: String(merged.changePct),
      volume: merged.volume ?? 0,
      marketCap: merged.marketCap !== null ? String(merged.marketCap) : null,
      peRatio: merged.peRatio !== null ? String(merged.peRatio) : null,
      eps: merged.eps !== null ? String(merged.eps) : null,
      dividendYield: merged.dividendYield !== null ? String(merged.dividendYield) : null,
      beta: merged.beta !== null ? String(merged.beta) : null,
      week52High: merged.week52High !== null ? String(merged.week52High) : null,
      week52Low: merged.week52Low !== null ? String(merged.week52Low) : null,
      fetchedAt: sql`now()`,
    })
    .onConflictDoUpdate({
      target: quotes.symbol,
      set: {
        price: String(merged.price),
        change: String(merged.change),
        changePct: String(merged.changePct),
        volume: merged.volume ?? 0,
        marketCap: merged.marketCap !== null ? String(merged.marketCap) : null,
        peRatio: merged.peRatio !== null ? String(merged.peRatio) : null,
        eps: merged.eps !== null ? String(merged.eps) : null,
        dividendYield: merged.dividendYield !== null ? String(merged.dividendYield) : null,
        beta: merged.beta !== null ? String(merged.beta) : null,
        week52High: merged.week52High !== null ? String(merged.week52High) : null,
        week52Low: merged.week52Low !== null ? String(merged.week52Low) : null,
        fetchedAt: sql`now()`,
      },
    })

  return {
    symbol,
    ...merged,
    volume: merged.volume ?? 0,
    fetchedAt: new Date().toISOString(),
  }
}
