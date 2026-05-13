import { getQuote } from "@/lib/market"
import { NextRequest, NextResponse } from "next/server"

export async function GET(req: NextRequest) {
  const symbol = req.nextUrl.searchParams.get("symbol")?.toUpperCase()
  if (!symbol) return NextResponse.json({ error: "symbol required" }, { status: 400 })
  try {
    const data = await getQuote(symbol)
    return NextResponse.json(data)
  } catch (err) {
    console.error("Quote error:", err instanceof Error ? err.message : err)
    return NextResponse.json({ error: "Data temporarily unavailable" }, { status: 503 })
  }
}
