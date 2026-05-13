import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@lankamerica/db"
import { accounts } from "@lankamerica/db"
import { and, eq } from "drizzle-orm"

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

  return NextResponse.json(account)
}

export async function DELETE(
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

  await db
    .delete(accounts)
    .where(and(eq(accounts.id, params.id), eq(accounts.userId, session.user.id)))

  return new NextResponse(null, { status: 204 })
}
