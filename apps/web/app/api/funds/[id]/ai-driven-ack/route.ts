import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@lankamerica/db"
import { accounts, funds } from "@lankamerica/db"
import { and, eq } from "drizzle-orm"

export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const [row] = await db
    .select({ fund: funds })
    .from(funds)
    .innerJoin(accounts, eq(funds.accountId, accounts.id))
    .where(and(eq(funds.id, params.id), eq(accounts.userId, session.user.id)))
    .limit(1)

  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const acknowledgedAt = new Date()

  const [updated] = await db
    .update(funds)
    .set({
      automationMode: "ai_driven",
      aiDrivenAcknowledgedAt: acknowledgedAt,
    })
    .where(eq(funds.id, params.id))
    .returning()

  return NextResponse.json(updated)
}
