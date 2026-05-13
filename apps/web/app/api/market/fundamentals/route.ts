import { auth } from "@/auth"
import { getFundamentals } from "@/lib/market"
import { NextRequest, NextResponse } from "next/server"

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const symbol = req.nextUrl.searchParams.get("symbol")?.toUpperCase()
  if (!symbol) return NextResponse.json({ error: "symbol required" }, { status: 400 })

  try {
    const data = await getFundamentals(symbol)
    return NextResponse.json(data)
  } catch (err) {
    if (err instanceof Error && err.message === "DATA_UNAVAILABLE") {
      return NextResponse.json({ error: "Data temporarily unavailable" }, { status: 503 })
    }
    console.error("Fundamentals error:", err instanceof Error ? err.message : err)
    return NextResponse.json({ error: "Data temporarily unavailable" }, { status: 503 })
  }
}
