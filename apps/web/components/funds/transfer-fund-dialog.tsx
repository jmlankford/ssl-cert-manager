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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatCurrency } from "@/lib/utils"
import type { Fund } from "./funds-page"

interface Account {
  id: string
  name: string
  cashBalance: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  fund: Fund
  account: Account
  onComplete: () => void
}

export function TransferFundDialog({
  open,
  onOpenChange,
  fund,
  account,
  onComplete,
}: Props) {
  const [direction, setDirection] = useState<"to_fund" | "from_fund">("to_fund")
  const [amount, setAmount] = useState("")
  const [loading, setLoading] = useState(false)

  const available =
    direction === "to_fund"
      ? parseFloat(account.cashBalance)
      : parseFloat(fund.cashBalance)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Enter a valid amount")
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`/api/funds/${fund.id}/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: numAmount, direction }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? "Transfer failed")
      }
      toast.success("Transfer complete")
      setAmount("")
      onOpenChange(false)
      onComplete()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Transfer failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Transfer Cash</DialogTitle>
          <DialogDescription>
            Move cash between account and fund
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Direction</Label>
            <Select
              value={direction}
              onValueChange={(v) => setDirection(v as "to_fund" | "from_fund")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="to_fund">
                  Account → Fund ({account.name} → {fund.name})
                </SelectItem>
                <SelectItem value="from_fund">
                  Fund → Account ({fund.name} → {account.name})
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Available: {formatCurrency(available)}
            </p>
          </div>

          <div className="space-y-2">
            <Label>Amount (USD)</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                $
              </span>
              <Input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="pl-7"
                type="number"
                min="0.01"
                step="0.01"
                max={available}
                required
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Transfer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
