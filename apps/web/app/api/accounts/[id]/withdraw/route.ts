import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@lankamerica/db"
import { accounts, accountTransactions } from "@lankamerica/db"
import { and, eq, sql } from "drizzle-orm"
import { z } from "zod"

const withdrawSchema = z.object({
  amount: z.number().positive("Amount must be positive"),
  note: z.string().max(500).optional(),
})

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const parsed = withdrawSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
  }

  const [account] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.id, params.id), eq(accounts.userId, session.user.id)))
    .limit(1)

  if (!account) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const { amount, note } = parsed.data
  const currentBalance = parseFloat(account.cashBalance)

  if (amount > currentBalance) {
    return NextResponse.json(
      { error: "Insufficient funds. Available balance: $" + currentBalance.toFixed(2) },
      { status: 422 }
    )
  }

  await db.batch([
    db.update(accounts)
      .set({ cashBalance: sql`${accounts.cashBalance} - ${amount}` })
      .where(eq(accounts.id, params.id)),
    db.insert(accountTransactions).values({
      accountId: params.id,
      type: "withdrawal",
      amount: amount.toString(),
      note: note ?? null,
    }),
  ])

  const [updated] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, params.id))
    .limit(1)

  return NextResponse.json(updated)
}
