import { auth } from "@/auth"
import { getCandles } from "@/lib/market"
import { NextRequest, NextResponse } from "next/server"

const VALID_TIMEFRAMES = ["1D", "1W", "1M"] as const
type Timeframe = (typeof VALID_TIMEFRAMES)[number]

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const symbol = req.nextUrl.searchParams.get("symbol")?.toUpperCase()
  if (!symbol) return NextResponse.json({ error: "symbol required" }, { status: 400 })

  const tf = req.nextUrl.searchParams.get("timeframe") as Timeframe | null
  if (!tf || !VALID_TIMEFRAMES.includes(tf)) {
    return NextResponse.json({ error: "timeframe must be 1D, 1W, or 1M" }, { status: 400 })
  }

  try {
    const data = await getCandles(symbol, tf)
    return NextResponse.json(data)
  } catch (err) {
    console.error("Candles error:", err instanceof Error ? err.message : err)
    return NextResponse.json({ error: "Data temporarily unavailable" }, { status: 503 })
  }
}
