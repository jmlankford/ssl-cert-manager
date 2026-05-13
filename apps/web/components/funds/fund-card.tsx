"use client"

import { useState } from "react"
import {
  ArrowLeftRight,
  Bot,
  Settings,
  Trash2,
  Zap,
} from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { formatCurrency } from "@/lib/utils"
import { TransferFundDialog } from "./transfer-fund-dialog"
import { AiDrivenAckModal } from "./ai-driven-ack-modal"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import type { Fund } from "./funds-page"

const RISK_LABELS: Record<string, string> = {
  conservative: "Conservative",
  moderate: "Moderate",
  aggressive: "Aggressive",
  very_aggressive: "Very Aggressive",
}

const RISK_COLORS: Record<string, string> = {
  conservative: "bg-blue-500/20 text-blue-400",
  moderate: "bg-green-500/20 text-green-400",
  aggressive: "bg-orange-500/20 text-orange-400",
  very_aggressive: "bg-red-500/20 text-red-400",
}

const AUTO_LABELS: Record<string, string> = {
  manual: "Manual",
  rules_engine: "Rules Engine",
  ai_driven: "AI Driven",
}

interface Account {
  id: string
  name: string
  cashBalance: string
}

interface Props {
  fund: Fund
  account: Account | undefined
  onUpdate: () => void
}

export function FundCard({ fund, account, onUpdate }: Props) {
  const [transferOpen, setTransferOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [ackOpen, setAckOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    setDeleting(true)
    try {
      const res = await fetch(`/api/funds/${fund.id}`, { method: "DELETE" })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? "Failed to delete fund")
      }
      toast.success("Fund deleted")
      setDeleteOpen(false)
      onUpdate()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete fund")
    } finally {
      setDeleting(false)
    }
  }

  async function handleAiDrivenAck() {
    try {
      const res = await fetch(`/api/funds/${fund.id}/ai-driven-ack`, {
        method: "POST",
      })
      if (!res.ok) throw new Error("Failed to update automation mode")
      toast.success("AI-driven automation enabled")
      setAckOpen(false)
      onUpdate()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed")
    }
  }

  const totalValue = parseFloat(fund.cashBalance)

  return (
    <>
      <Card className="flex flex-col">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-base leading-tight">{fund.name}</CardTitle>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
          {fund.description && (
            <p className="text-xs text-muted-foreground leading-relaxed mt-1">
              {fund.description}
            </p>
          )}
        </CardHeader>
        <CardContent className="flex-1 space-y-4">
          {/* Balances */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-xs text-muted-foreground">Cash</p>
              <p className="text-sm font-semibold">{formatCurrency(fund.cashBalance)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Invested</p>
              <p className="text-sm font-semibold text-muted-foreground">$0.00</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="text-sm font-semibold">{formatCurrency(totalValue)}</p>
            </div>
          </div>

          {/* Badges */}
          <div className="flex flex-wrap gap-1.5">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${RISK_COLORS[fund.riskProfile] ?? "bg-muted text-muted-foreground"}`}
            >
              {RISK_LABELS[fund.riskProfile] ?? fund.riskProfile}
            </span>
            <Badge variant="outline" className="text-xs gap-1">
              {fund.automationMode === "ai_driven" ? (
                <Bot className="h-3 w-3" />
              ) : fund.automationMode === "rules_engine" ? (
                <Zap className="h-3 w-3" />
              ) : null}
              {AUTO_LABELS[fund.automationMode] ?? fund.automationMode}
            </Badge>
          </div>

          {/* Strategy tags */}
          {fund.strategyTags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {fund.strategyTags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          {/* Account */}
          {account && (
            <p className="text-xs text-muted-foreground">
              Account: {account.name}
            </p>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 flex-1"
              onClick={() => setTransferOpen(true)}
              disabled={!account}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Transfer
            </Button>
          </div>
        </CardContent>
      </Card>

      {account && (
        <TransferFundDialog
          open={transferOpen}
          onOpenChange={setTransferOpen}
          fund={fund}
          account={account}
          onComplete={onUpdate}
        />
      )}

      <AiDrivenAckModal
        open={ackOpen}
        onConfirm={handleAiDrivenAck}
        onCancel={() => setAckOpen(false)}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Fund</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{fund.name}&quot;? All positions,
              transactions, and conversations will be permanently deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              Delete Fund
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
