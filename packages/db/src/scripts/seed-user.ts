/**
 * Creates the initial admin user.
 * Run once after DB setup: pnpm db:seed
 * Required env vars: DATABASE_URL, SEED_PASSWORD
 */
import "dotenv/config"
import { neon } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"
import { users } from "../schema/users"
import { eq } from "drizzle-orm"
import * as bcrypt from "bcryptjs"

const ADMIN_EMAIL = "jmlankford3@gmail.com"

async function main() {
  const password = process.env.SEED_PASSWORD

  if (!password) {
    console.error("SEED_PASSWORD must be set")
    process.exit(1)
  }

  const sql = neon(process.env.DATABASE_URL!)
  const db = drizzle(sql)

  const hashedPassword = await bcrypt.hash(password, 12)

  const [user] = await db
    .insert(users)
    .values({ email: ADMIN_EMAIL, hashedPassword })
    .onConflictDoUpdate({ target: users.email, set: { hashedPassword } })
    .returning()

  console.log(`Upserted user: ${user.email} (id: ${user.id})`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
