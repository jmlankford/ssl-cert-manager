"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { formatCurrency } from "@/lib/utils"

interface Account {
  id: string
  name: string
  cashBalance: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: "deposit" | "withdraw"
  account: Account
  onComplete: () => void
}

export function DepositWithdrawDialog({
  open,
  onOpenChange,
  mode,
  account,
  onComplete,
}: Props) {
  const [amount, setAmount] = useState("")
  const [note, setNote] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Enter a valid amount greater than zero")
      return
    }

    setLoading(true)
    try {
      const endpoint =
        mode === "deposit"
          ? `/api/accounts/${account.id}/deposit`
          : `/api/accounts/${account.id}/withdraw`

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: numAmount, note: note || undefined }),
      })

      if (!res.ok) {
        let message = "Transaction failed"
        try { message = (await res.json()).error ?? message } catch {}
        throw new Error(message)
      }

      toast.success(mode === "deposit" ? "Deposit complete" : "Withdrawal complete")
      setAmount("")
      setNote("")
      onOpenChange(false)
      onComplete()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Transaction failed")
    } finally {
      setLoading(false)
    }
  }

  const title = mode === "deposit" ? "Deposit Cash" : "Withdraw Cash"
  const actionLabel = mode === "deposit" ? "Deposit" : "Withdraw"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Account: <strong>{account.name}</strong> &mdash; Available:{" "}
            <strong>{formatCurrency(account.cashBalance)}</strong>
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount (USD)</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                $
              </span>
              <Input
                id="amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="pl-7"
                type="number"
                min="0.01"
                step="0.01"
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="note">Note (optional)</Label>
            <Textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Initial funding"
              rows={2}
              maxLength={500}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {actionLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
