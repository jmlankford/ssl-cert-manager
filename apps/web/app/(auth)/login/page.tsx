import { LoginForm } from "@/components/auth/login-form"
import { auth } from "@/auth"
import { redirect } from "next/navigation"

export default async function LoginPage() {
  const session = await auth()
  if (session) redirect("/accounts")

  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold tracking-tight">LankAmerica Invest</h1>
          <p className="text-sm text-muted-foreground">
            Personal investment research platform
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  )
}
