"use client"

import { Brain, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

interface AdvisorPanelProps {
  open: boolean
  onClose: () => void
}

export function AdvisorPanel({ open, onClose }: AdvisorPanelProps) {
  return (
    <aside
      className={cn(
        "flex flex-col border-l bg-card transition-all duration-300 overflow-hidden",
        open ? "w-96" : "w-0 border-l-0"
      )}
    >
      {open && (
        <>
          <div className="flex h-14 items-center justify-between border-b px-4">
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-primary" />
              <span className="font-semibold text-sm">AI Advisor</span>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex-1 flex items-center justify-center p-6 text-center">
            <div className="space-y-2">
              <Brain className="h-10 w-10 text-muted-foreground mx-auto" />
              <p className="text-sm text-muted-foreground">
                Select a fund to start an advisor conversation
              </p>
            </div>
          </div>
        </>
      )}
    </aside>
  )
}

interface AdvisorToggleButtonProps {
  open: boolean
  onToggle: () => void
}

export function AdvisorToggleButton({ open, onToggle }: AdvisorToggleButtonProps) {
  if (open) return null
  return (
    <Button
      variant="outline"
      size="sm"
      className="fixed right-4 top-4 z-40 gap-2"
      onClick={onToggle}
    >
      <Brain className="h-4 w-4" />
      <span className="hidden sm:inline">Advisor</span>
    </Button>
  )
}
