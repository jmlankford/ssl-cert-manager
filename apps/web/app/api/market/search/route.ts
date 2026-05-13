import { NextRequest, NextResponse } from "next/server"

interface PolygonTicker {
  ticker: string
  name: string
  primary_exchange: string
}

interface PolygonSearchResponse {
  results?: PolygonTicker[]
}

interface SearchResult {
  ticker: string
  name: string
  exchange: string
}

// Module-level cache: 5-min TTL to stay under Polygon free-tier 5 req/min limit.
// Three parallel calls per query would exhaust the limit without it.
const cache = new Map<string, { results: SearchResult[]; expiresAt: number }>()
const CACHE_TTL_MS = 5 * 60 * 1000

async function polygonGet(url: string): Promise<PolygonTicker[]> {
  const res = await fetch(url, { next: { revalidate: 0 } })
  if (!res.ok) throw new Error(`Polygon ${res.status}`)
  const data: PolygonSearchResponse = await res.json()
  return data.results ?? []
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim().toUpperCase()
  if (!q) return NextResponse.json({ error: "q required" }, { status: 400 })

  const key = q.toLowerCase()
  const cached = cache.get(key)
  if (cached && Date.now() < cached.expiresAt) {
    return NextResponse.json(cached.results)
  }

  const apiKey = process.env.POLYGON_API_KEY
  if (!apiKey) return NextResponse.json([], { status: 200 })

  const BASE = "https://api.polygon.io/v3/reference/tickers"
  // QUERY_NEXT advances the last character by one for prefix range search
  const queryNext = q.slice(0, -1) + String.fromCharCode(q.charCodeAt(q.length - 1) + 1)

  const [exactResults, fuzzyResults, prefixResults] = await Promise.all([
    // Call 1: exact ticker match — guarantees "PG" is in the set if it exists
    polygonGet(`${BASE}?ticker=${encodeURIComponent(q)}&active=true&market=stocks&apiKey=${apiKey}`)
      .catch((err) => { console.error("[search] exact call failed:", err.message); return [] as PolygonTicker[] }),

    // Call 2: fuzzy name + ticker search — catches "procter" → Procter & Gamble
    polygonGet(`${BASE}?search=${encodeURIComponent(q)}&active=true&market=stocks&limit=20&apiKey=${apiKey}`)
      .catch((err) => { console.error("[search] fuzzy call failed:", err.message); return [] as PolygonTicker[] }),

    // Call 3: ticker prefix range — catches PGE, PGR, PGNY etc.
    // market=stocks filters OTC so 30 results cover more alphabetical ground
    polygonGet(`${BASE}?ticker.gte=${encodeURIComponent(q)}&ticker.lt=${encodeURIComponent(queryNext)}&active=true&market=stocks&limit=30&sort=ticker&order=asc&apiKey=${apiKey}`)
      .catch((err) => { console.error("[search] prefix call failed:", err.message); return [] as PolygonTicker[] }),
  ])

  // Merge and deduplicate by ticker symbol — client handles ranking
  const seen = new Set<string>()
  const merged: SearchResult[] = []
  for (const ticker of [...exactResults, ...fuzzyResults, ...prefixResults]) {
    if (!ticker.ticker || seen.has(ticker.ticker)) continue
    seen.add(ticker.ticker)
    merged.push({
      ticker: ticker.ticker,
      name: ticker.name ?? ticker.ticker,
      exchange: ticker.primary_exchange ?? "",
    })
  }

  if (merged.length > 0) {
    cache.set(key, { results: merged, expiresAt: Date.now() + CACHE_TTL_MS })
  }

  return NextResponse.json(merged)
}
