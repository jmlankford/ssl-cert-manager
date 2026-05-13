"use client"

import { useState, useEffect } from "react"
import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Loader2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils"
import { toast } from "sonner"

interface Transaction {
  id: string
  type: string
  amount: string
  note: string | null
  createdAt: string
}

interface Account {
  id: string
  name: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  account: Account
}

const TX_LABELS: Record<string, string> = {
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  transfer_to_fund: "Transfer → Fund",
  transfer_from_fund: "Transfer ← Fund",
  dividend: "Dividend",
}

const TX_ICONS: Record<string, React.ReactNode> = {
  deposit: <ArrowDownLeft className="h-3.5 w-3.5 text-positive" />,
  withdrawal: <ArrowUpRight className="h-3.5 w-3.5 text-negative" />,
  transfer_to_fund: <ArrowLeftRight className="h-3.5 w-3.5 text-muted-foreground" />,
  transfer_from_fund: <ArrowLeftRight className="h-3.5 w-3.5 text-muted-foreground" />,
  dividend: <ArrowDownLeft className="h-3.5 w-3.5 text-positive" />,
}

export function TransactionLedgerDialog({ open, onOpenChange, account }: Props) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    fetch(`/api/accounts/${account.id}/transactions`)
      .then((r) => r.json())
      .then(setTransactions)
      .catch(() => toast.error("Failed to load transactions"))
      .finally(() => setLoading(false))
  }, [open, account.id])

  const isInflow = (type: string) =>
    type === "deposit" || type === "transfer_from_fund" || type === "dividend"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Transaction History — {account.name}</DialogTitle>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-10">
              No transactions yet
            </p>
          ) : (
            transactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between py-2 border-b last:border-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {TX_ICONS[tx.type] ?? <ArrowLeftRight className="h-3.5 w-3.5 text-muted-foreground" />}
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {TX_LABELS[tx.type] ?? tx.type}
                    </p>
                    {tx.note && (
                      <p className="text-xs text-muted-foreground truncate">
                        {tx.note}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {new Date(tx.createdAt).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                <span
                  className={
                    isInflow(tx.type)
                      ? "text-positive font-medium text-sm"
                      : "text-negative font-medium text-sm"
                  }
                >
                  {isInflow(tx.type) ? "+" : "-"}
                  {formatCurrency(tx.amount)}
                </span>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
