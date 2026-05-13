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
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { AiDrivenAckModal } from "./ai-driven-ack-modal"

interface Account {
  id: string
  name: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  accounts: Account[]
  onCreated: () => void
}

export function CreateFundDialog({ open, onOpenChange, accounts, onCreated }: Props) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "")
  const [riskProfile, setRiskProfile] = useState("moderate")
  const [automationMode, setAutomationMode] = useState("manual")
  const [strategyTags, setStrategyTags] = useState("")
  const [loading, setLoading] = useState(false)
  const [pendingAiDriven, setPendingAiDriven] = useState(false)
  const [ackOpen, setAckOpen] = useState(false)

  function handleAutomationChange(value: string) {
    if (value === "ai_driven") {
      setPendingAiDriven(true)
      setAckOpen(true)
    } else {
      setAutomationMode(value)
    }
  }

  function handleAckConfirm() {
    setAutomationMode("ai_driven")
    setPendingAiDriven(false)
    setAckOpen(false)
  }

  function handleAckCancel() {
    setPendingAiDriven(false)
    setAckOpen(false)
    setAutomationMode("manual")
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const tags = strategyTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)

      const res = await fetch("/api/funds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId,
          name,
          description: description || undefined,
          riskProfile,
          automationMode,
          strategyTags: tags,
        }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? "Failed to create fund")
      }
      const fund = await res.json()

      // If ai_driven, log acknowledgment
      if (automationMode === "ai_driven") {
        await fetch(`/api/funds/${fund.id}/ai-driven-ack`, { method: "POST" })
      }

      toast.success("Fund created")
      setName("")
      setDescription("")
      setStrategyTags("")
      setAutomationMode("manual")
      onOpenChange(false)
      onCreated()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create fund")
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Fund</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Account</Label>
              <Select value={accountId} onValueChange={setAccountId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Fund name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Tech Growth, Dividend Income"
                required
                maxLength={100}
              />
            </div>

            <div className="space-y-2">
              <Label>Description (optional)</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Strategy description..."
                rows={2}
                maxLength={500}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Risk profile</Label>
                <Select value={riskProfile} onValueChange={setRiskProfile}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="conservative">Conservative</SelectItem>
                    <SelectItem value="moderate">Moderate</SelectItem>
                    <SelectItem value="aggressive">Aggressive</SelectItem>
                    <SelectItem value="very_aggressive">Very Aggressive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Automation</Label>
                <Select value={automationMode} onValueChange={handleAutomationChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual</SelectItem>
                    <SelectItem value="rules_engine">Rules Engine</SelectItem>
                    <SelectItem value="ai_driven">AI Driven</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Strategy tags (optional, comma-separated)</Label>
              <Input
                value={strategyTags}
                onChange={(e) => setStrategyTags(e.target.value)}
                placeholder="e.g. growth, dividends, options"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading || !name.trim() || !accountId}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Fund
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AiDrivenAckModal
        open={ackOpen}
        onConfirm={handleAckConfirm}
        onCancel={handleAckCancel}
      />
    </>
  )
}
