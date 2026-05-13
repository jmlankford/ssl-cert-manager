import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { db, users } from "@lankamerica/db"
import { eq } from "drizzle-orm"
import bcrypt from "bcryptjs"
import { z } from "zod"

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
})

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await req.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }

  const { currentPassword, newPassword } = parsed.data

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1)

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  const valid = await bcrypt.compare(currentPassword, user.hashedPassword)
  if (!valid) {
    return NextResponse.json({ error: "Current password is incorrect" }, { status: 422 })
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12)
  await db.update(users).set({ hashedPassword }).where(eq(users.id, user.id))

  return NextResponse.json({ ok: true })
}
