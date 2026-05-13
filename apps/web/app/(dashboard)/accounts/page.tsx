import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { AccountsPage } from "@/components/accounts/accounts-page"

export default async function AccountsRoute() {
  const session = await auth()
  if (!session) redirect("/login")

  return <AccountsPage />
}
