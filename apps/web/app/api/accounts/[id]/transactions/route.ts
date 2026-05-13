import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@lankamerica/db"
import { accounts, accountTransactions } from "@lankamerica/db"
import { and, desc, eq } from "drizzle-orm"

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const [account] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.id, params.id), eq(accounts.userId, session.user.id)))
    .limit(1)

  if (!account) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const txs = await db
    .select()
    .from(accountTransactions)
    .where(eq(accountTransactions.accountId, params.id))
    .orderBy(desc(accountTransactions.createdAt))

  return NextResponse.json(txs)
}
