import { auth } from "@/auth"
import { db, watchlistSymbols } from "@lankamerica/db"
import { eq } from "drizzle-orm"
import { NextRequest, NextResponse } from "next/server"

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const rows = await db
    .select()
    .from(watchlistSymbols)
    .where(eq(watchlistSymbols.userId, session.user.id))
    .orderBy(watchlistSymbols.addedAt)

  return NextResponse.json(rows.map((r) => r.symbol))
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const symbol = typeof body.symbol === "string" ? body.symbol.toUpperCase().trim() : null
  if (!symbol) return NextResponse.json({ error: "symbol required" }, { status: 400 })

  await db
    .insert(watchlistSymbols)
    .values({ userId: session.user.id, symbol })
    .onConflictDoNothing()

  const rows = await db
    .select()
    .from(watchlistSymbols)
    .where(eq(watchlistSymbols.userId, session.user.id))
    .orderBy(watchlistSymbols.addedAt)

  return NextResponse.json(rows.map((r) => r.symbol))
}
