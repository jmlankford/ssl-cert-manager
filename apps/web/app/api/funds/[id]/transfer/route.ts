import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@lankamerica/db"
import { accounts, accountTransactions, funds } from "@lankamerica/db"
import { and, eq, sql } from "drizzle-orm"
import { z } from "zod"

const transferSchema = z.object({
  amount: z.number().positive("Amount must be positive"),
  direction: z.enum(["to_fund", "from_fund"]),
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
  const parsed = transferSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
  }

  // Verify fund belongs to user
  const [row] = await db
    .select({ fund: funds, account: accounts })
    .from(funds)
    .innerJoin(accounts, eq(funds.accountId, accounts.id))
    .where(and(eq(funds.id, params.id), eq(accounts.userId, session.user.id)))
    .limit(1)

  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const { fund, account } = row
  const { amount, direction } = parsed.data

  if (direction === "to_fund") {
    const accountBalance = parseFloat(account.cashBalance)
    if (amount > accountBalance) {
      return NextResponse.json(
        { error: `Insufficient account cash. Available: $${accountBalance.toFixed(2)}` },
        { status: 422 }
      )
    }

    await db.batch([
      db.update(accounts)
        .set({ cashBalance: sql`${accounts.cashBalance} - ${amount}` })
        .where(eq(accounts.id, account.id)),
      db.update(funds)
        .set({ cashBalance: sql`${funds.cashBalance} + ${amount}` })
        .where(eq(funds.id, params.id)),
      db.insert(accountTransactions).values({
        accountId: account.id,
        type: "transfer_to_fund",
        amount: amount.toString(),
        note: `Transfer to fund: ${fund.name}`,
      }),
    ])
  } else {
    const fundBalance = parseFloat(fund.cashBalance)
    if (amount > fundBalance) {
      return NextResponse.json(
        { error: `Insufficient fund cash. Available: $${fundBalance.toFixed(2)}` },
        { status: 422 }
      )
    }

    await db.batch([
      db.update(funds)
        .set({ cashBalance: sql`${funds.cashBalance} - ${amount}` })
        .where(eq(funds.id, params.id)),
      db.update(accounts)
        .set({ cashBalance: sql`${accounts.cashBalance} + ${amount}` })
        .where(eq(accounts.id, account.id)),
      db.insert(accountTransactions).values({
        accountId: account.id,
        type: "transfer_from_fund",
        amount: amount.toString(),
        note: `Transfer from fund: ${fund.name}`,
      }),
    ])
  }

  const [updatedFund] = await db
    .select()
    .from(funds)
    .where(eq(funds.id, params.id))
    .limit(1)

  return NextResponse.json(updatedFund)
}
