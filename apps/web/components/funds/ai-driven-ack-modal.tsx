"use client"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { AlertTriangle } from "lucide-react"

interface Props {
  open: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function AiDrivenAckModal({ open, onConfirm, onCancel }: Props) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onCancel() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <AlertTriangle className="h-5 w-5 text-yellow-500 shrink-0" />
            <DialogTitle>AI-Driven Automation</DialogTitle>
          </div>
          <DialogDescription asChild>
            <div className="text-sm text-foreground leading-relaxed space-y-3 pt-2">
              <p className="font-medium text-base">
                I understand that AI-driven automation will propose trades on my behalf. I am responsible for reviewing and approving each proposal. This is simulated paper trading only.
              </p>
              <p className="text-muted-foreground">
                In AI-driven mode, the advisor will generate trade proposals for your review. No trades will execute without your explicit approval. This acknowledgment is logged with a timestamp.
              </p>
            </div>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={onConfirm}>
            I Understand — Enable AI Automation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
