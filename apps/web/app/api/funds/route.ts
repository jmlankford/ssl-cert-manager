import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@lankamerica/db"
import { accounts, funds } from "@lankamerica/db"
import { and, eq } from "drizzle-orm"
import { z } from "zod"

const createFundSchema = z.object({
  accountId: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  riskProfile: z.enum(["conservative", "moderate", "aggressive", "very_aggressive"]),
  automationMode: z.enum(["manual", "rules_engine", "ai_driven"]),
  strategyTags: z.array(z.string()).optional(),
})

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const accountId = searchParams.get("accountId")

  // Only return funds belonging to the user's accounts
  const userAccounts = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.userId, session.user.id))

  const accountIds = userAccounts.map((a) => a.id)
  if (accountIds.length === 0) return NextResponse.json([])

  let query = db.select().from(funds)

  if (accountId) {
    if (!accountIds.includes(accountId)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    const result = await db.select().from(funds).where(eq(funds.accountId, accountId))
    return NextResponse.json(result)
  }

  // Return all funds across all user accounts
  const { inArray } = await import("drizzle-orm")
  const allFunds = await db
    .select()
    .from(funds)
    .where(inArray(funds.accountId, accountIds))
    .orderBy(funds.createdAt)

  return NextResponse.json(allFunds)
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await request.json()
  const parsed = createFundSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
  }

  // Verify account belongs to user
  const [account] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.id, parsed.data.accountId), eq(accounts.userId, session.user.id)))
    .limit(1)

  if (!account) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 })
  }

  const [fund] = await db
    .insert(funds)
    .values({
      accountId: parsed.data.accountId,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      riskProfile: parsed.data.riskProfile,
      automationMode: parsed.data.automationMode,
      strategyTags: parsed.data.strategyTags ?? [],
    })
    .returning()

  return NextResponse.json(fund, { status: 201 })
}
