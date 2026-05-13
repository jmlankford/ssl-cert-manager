import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { FundsPage } from "@/components/funds/funds-page"

export default async function FundsRoute() {
  const session = await auth()
  if (!session) redirect("/login")

  return <FundsPage />
}
