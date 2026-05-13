import { auth } from "@/auth"
import { db, watchlistSymbols } from "@lankamerica/db"
import { and, eq } from "drizzle-orm"
import { NextRequest, NextResponse } from "next/server"

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { symbol: string } }
) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const symbol = params.symbol.toUpperCase()

  await db
    .delete(watchlistSymbols)
    .where(
      and(
        eq(watchlistSymbols.userId, session.user.id),
        eq(watchlistSymbols.symbol, symbol)
      )
    )

  return NextResponse.json({ ok: true })
}
