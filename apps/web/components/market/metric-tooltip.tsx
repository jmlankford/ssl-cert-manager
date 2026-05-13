"use client"

import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"

interface MetricTooltipProps {
  explanation: string
  children: React.ReactNode
}

export function MetricTooltip({ explanation, children }: MetricTooltipProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="cursor-help underline decoration-dotted decoration-muted-foreground underline-offset-2">
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-xs leading-relaxed">
        {explanation}
      </TooltipContent>
    </Tooltip>
  )
}
