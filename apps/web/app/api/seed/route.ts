import { NextRequest, NextResponse } from "next/server"
import { db, users } from "@lankamerica/db"
import bcrypt from "bcryptjs"

const ADMIN_EMAIL = "jmlankford3@gmail.com"

export async function POST(req: NextRequest) {
  const seedPassword = process.env.SEED_PASSWORD
  if (!seedPassword) {
    return NextResponse.json({ error: "SEED_PASSWORD not configured" }, { status: 500 })
  }

  const { token } = await req.json()
  if (token !== seedPassword) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const hashedPassword = await bcrypt.hash(seedPassword, 12)

  const [user] = await db
    .insert(users)
    .values({ email: ADMIN_EMAIL, hashedPassword })
    .onConflictDoUpdate({ target: users.email, set: { hashedPassword } })
    .returning({ id: users.id, email: users.email })

  return NextResponse.json({ ok: true, email: user.email, id: user.id })
}
