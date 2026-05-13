import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { Construction } from "lucide-react"

export default async function TerminalPage() {
  const session = await auth()
  if (!session) redirect("/login")

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-4">
      <Construction className="h-10 w-10 text-muted-foreground" />
      <div>
        <h1 className="text-2xl font-bold">Terminal</h1>
        <p className="text-muted-foreground mt-2">
          Coming in Phase 1G — mini Bloomberg terminal
        </p>
      </div>
    </div>
  )
}
