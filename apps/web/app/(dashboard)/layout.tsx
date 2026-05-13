"use client"

import { useState } from "react"
import { Sidebar } from "@/components/layout/sidebar"
import { AdvisorPanel, AdvisorToggleButton } from "@/components/layout/advisor-panel"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [advisorOpen, setAdvisorOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 overflow-y-auto">
          <div className="p-6">{children}</div>
        </main>
        <AdvisorPanel
          open={advisorOpen}
          onClose={() => setAdvisorOpen(false)}
        />
      </div>
      <AdvisorToggleButton
        open={advisorOpen}
        onToggle={() => setAdvisorOpen(true)}
      />
    </div>
  )
}
