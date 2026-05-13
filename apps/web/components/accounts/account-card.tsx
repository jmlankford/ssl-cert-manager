"use client"

import { useState } from "react"
import { ArrowDownLeft, ArrowUpRight, History, MoreVertical, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils"
import { DepositWithdrawDialog } from "./deposit-withdraw-dialog"
import { TransactionLedgerDialog } from "./transaction-ledger-dialog"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"

interface Account {
  id: string
  name: string
  currency: string
  cashBalance: string
  createdAt: string
}

interface Props {
  account: Account
  onUpdate: () => void
}

export function AccountCard({ account, onUpdate }: Props) {
  const [depositOpen, setDepositOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [ledgerOpen, setLedgerOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    setDeleting(true)
    try {
      const res = await fetch(`/api/accounts/${account.id}`, {
        method: "DELETE",
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? "Failed to delete account")
      }
      toast.success("Account deleted")
      setDeleteOpen(false)
      onUpdate()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete account")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Card className="flex flex-col">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <CardTitle className="text-base">{account.name}</CardTitle>
            <div className="flex items-center gap-1">
              <Badge variant="outline" className="text-xs">
                {account.currency}
              </Badge>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex-1 space-y-4">
          <div>
            <p className="text-xs text-muted-foreground">Available Cash</p>
            <p className="text-3xl font-bold tracking-tight">
              {formatCurrency(account.cashBalance)}
            </p>
          </div>

          <div className="flex gap-2 flex-wrap">
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-positive border-positive/40 hover:bg-positive/10"
              onClick={() => setDepositOpen(true)}
            >
              <ArrowDownLeft className="h-3.5 w-3.5" />
              Deposit
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => setWithdrawOpen(true)}
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              Withdraw
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="gap-1.5 text-muted-foreground"
              onClick={() => setLedgerOpen(true)}
            >
              <History className="h-3.5 w-3.5" />
              History
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Created{" "}
            {new Date(account.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </CardContent>
      </Card>

      <DepositWithdrawDialog
        open={depositOpen}
        onOpenChange={setDepositOpen}
        mode="deposit"
        account={account}
        onComplete={onUpdate}
      />
      <DepositWithdrawDialog
        open={withdrawOpen}
        onOpenChange={setWithdrawOpen}
        mode="withdraw"
        account={account}
        onComplete={onUpdate}
      />
      <TransactionLedgerDialog
        open={ledgerOpen}
        onOpenChange={setLedgerOpen}
        account={account}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Account</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{account.name}&quot;? This action
              cannot be undone. All transaction history will be lost.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
