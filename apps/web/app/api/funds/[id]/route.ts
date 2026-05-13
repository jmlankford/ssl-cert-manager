import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@lankamerica/db"
import { accounts, funds } from "@lankamerica/db"
import { and, eq } from "drizzle-orm"
import { z } from "zod"

async function getFundWithOwnerCheck(fundId: string, userId: string) {
  const [fund] = await db
    .select({ fund: funds, account: accounts })
    .from(funds)
    .innerJoin(accounts, eq(funds.accountId, accounts.id))
    .where(and(eq(funds.id, fundId), eq(accounts.userId, userId)))
    .limit(1)
  return fund?.fund ?? null
}

const updateFundSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).nullable().optional(),
  riskProfile: z.enum(["conservative", "moderate", "aggressive", "very_aggressive"]).optional(),
  automationMode: z.enum(["manual", "rules_engine", "ai_driven"]).optional(),
  strategyTags: z.array(z.string()).optional(),
  aiDrivenAcknowledgedAt: z.string().datetime().optional(),
})

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const fund = await getFundWithOwnerCheck(params.id, session.user.id)
  if (!fund) return NextResponse.json({ error: "Not found" }, { status: 404 })

  return NextResponse.json(fund)
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const fund = await getFundWithOwnerCheck(params.id, session.user.id)
  if (!fund) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const body = await request.json()
  const parsed = updateFundSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 })
  }

  const updateData: Partial<typeof funds.$inferInsert> = {}
  if (parsed.data.name !== undefined) updateData.name = parsed.data.name
  if (parsed.data.description !== undefined) updateData.description = parsed.data.description
  if (parsed.data.riskProfile !== undefined) updateData.riskProfile = parsed.data.riskProfile
  if (parsed.data.automationMode !== undefined) updateData.automationMode = parsed.data.automationMode
  if (parsed.data.strategyTags !== undefined) updateData.strategyTags = parsed.data.strategyTags
  if (parsed.data.aiDrivenAcknowledgedAt !== undefined) {
    updateData.aiDrivenAcknowledgedAt = new Date(parsed.data.aiDrivenAcknowledgedAt)
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json(fund)
  }

  const [updated] = await db
    .update(funds)
    .set(updateData)
    .where(eq(funds.id, params.id))
    .returning()

  return NextResponse.json(updated)
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const fund = await getFundWithOwnerCheck(params.id, session.user.id)
  if (!fund) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (parseFloat(fund.cashBalance) > 0) {
    return NextResponse.json(
      { error: "Cannot delete a fund with remaining cash balance. Transfer funds out first." },
      { status: 422 }
    )
  }

  await db.delete(funds).where(eq(funds.id, params.id))
  return new NextResponse(null, { status: 204 })
}
