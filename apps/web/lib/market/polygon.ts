// NOTE: Polygon free tier is 5 calls/minute. Do not add snapshot endpoint calls. See CLAUDE.md.
import { withBackoff } from "./backoff"

const BASE = "https://api.polygon.io"

export interface PolygonAggregatesResponse {
  ticker: string
  resultsCount: number
  adjusted: boolean
  results: Array<{
    v: number
    vw: number
    o: number
    c: number
    h: number
    l: number
    t: number
    n: number
  }>
  status: string
}

export interface PolygonTickerDetailsResponse {
  results: {
    ticker: string
    name: string
    market: string
    primary_exchange: string
    market_cap: number | null
    description: string | null
    sic_description: string | null
  }
  status: string
}

export interface PolygonSearchResponse {
  results: Array<{
    ticker: string
    name: string
    market: string
    primary_exchange: string
    type: string
    active: boolean
  }>
  status: string
}

async function polygonFetch<T>(path: string): Promise<T> {
  const apiKey = process.env.POLYGON_API_KEY
  if (!apiKey) throw new Error("POLYGON_API_KEY not configured")

  const separator = path.includes("?") ? "&" : "?"
  const url = `${BASE}${path}${separator}apiKey=${apiKey}`

  return withBackoff(async () => {
    const res = await fetch(url, { next: { revalidate: 0 } })
    if (res.status === 429) throw new Error("POLYGON_RATE_LIMIT")
    if (!res.ok) throw new Error(`Polygon error: ${res.status}`)
    return res.json() as Promise<T>
  })
}

// NOTE: Polygon free tier is 5 calls/minute. Do not add snapshot endpoint calls. See CLAUDE.md.
export async function polygonAggregates(
  symbol: string,
  from: string,
  to: string,
  timespan: "day" | "week" | "month"
): Promise<PolygonAggregatesResponse> {
  return polygonFetch<PolygonAggregatesResponse>(
    `/v2/aggs/ticker/${encodeURIComponent(symbol)}/range/1/${timespan}/${from}/${to}?adjusted=true&sort=asc&limit=5000`
  )
}

// NOTE: Polygon free tier is 5 calls/minute. Do not add snapshot endpoint calls. See CLAUDE.md.
export async function polygonTickerDetails(symbol: string): Promise<PolygonTickerDetailsResponse> {
  return polygonFetch<PolygonTickerDetailsResponse>(
    `/v3/reference/tickers/${encodeURIComponent(symbol)}`
  )
}

// NOTE: Polygon free tier is 5 calls/minute. Do not add snapshot endpoint calls. See CLAUDE.md.
export async function polygonSearch(query: string): Promise<PolygonSearchResponse> {
  return polygonFetch<PolygonSearchResponse>(
    `/v3/reference/tickers?search=${encodeURIComponent(query)}&active=true&market=stocks&limit=10`
  )
}
