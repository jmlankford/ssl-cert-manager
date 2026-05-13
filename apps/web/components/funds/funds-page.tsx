"use client"

import { useState, useEffect, useCallback } from "react"
import { Plus, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { FundCard } from "./fund-card"
import { CreateFundDialog } from "./create-fund-dialog"
import { toast } from "sonner"

export interface Fund {
  id: string
  accountId: string
  name: string
  description: string | null
  riskProfile: string
  automationMode: string
  strategyTags: string[]
  cashBalance: string
  aiDrivenAcknowledgedAt: string | null
  createdAt: string
}

interface Account {
  id: string
  name: string
  cashBalance: string
}

export function FundsPage() {
  const [funds, setFunds] = useState<Fund[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [fundsRes, accountsRes] = await Promise.all([
        fetch("/api/funds"),
        fetch("/api/accounts"),
      ])
      if (!fundsRes.ok || !accountsRes.ok) throw new Error("Failed to load data")
      const [fundsData, accountsData] = await Promise.all([
        fundsRes.json(),
        accountsRes.json(),
      ])
      setFunds(fundsData)
      setAccounts(accountsData)
    } catch {
      toast.error("Failed to load funds")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const accountMap = Object.fromEntries(accounts.map((a) => [a.id, a]))
  const totalFundCash = funds.reduce((s, f) => s + parseFloat(f.cashBalance), 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Funds</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Investment strategy groupings
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={fetchData}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button
            onClick={() => setCreateOpen(true)}
            disabled={accounts.length === 0}
          >
            <Plus className="h-4 w-4" />
            New Fund
          </Button>
        </div>
      </div>

      {accounts.length === 0 && !loading && (
        <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Create an account first before creating funds.
        </div>
      )}

      {!loading && funds.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">
              Funds
            </p>
            <p className="text-2xl font-bold mt-1">{funds.length}</p>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">
              Total Fund Cash
            </p>
            <p className="text-2xl font-bold mt-1">
              {new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
              }).format(totalFundCash)}
            </p>
          </div>
          <div className="rounded-lg border bg-card p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">
              Invested Value
            </p>
            <p className="text-2xl font-bold mt-1">$0.00</p>
            <p className="text-xs text-muted-foreground">Available in Phase 1B</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-56 rounded-lg border bg-card animate-pulse"
            />
          ))}
        </div>
      ) : funds.length === 0 && accounts.length > 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-muted-foreground mb-4">No funds yet</p>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Create your first fund
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {funds.map((fund) => (
            <FundCard
              key={fund.id}
              fund={fund}
              account={accountMap[fund.accountId]}
              onUpdate={fetchData}
            />
          ))}
        </div>
      )}

      <CreateFundDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        accounts={accounts}
        onCreated={fetchData}
      />
    </div>
  )
}
