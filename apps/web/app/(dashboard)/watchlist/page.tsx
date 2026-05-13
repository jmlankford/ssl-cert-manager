"use client"

import { useEffect, useState, useCallback } from "react"
import { toast } from "sonner"
import { X, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { QuoteCard } from "@/components/market/quote-card"
import { CandlestickChart } from "@/components/market/candlestick-chart"
import { SymbolSearch } from "@/components/market/symbol-search"

export default function WatchlistPage() {
  const [symbols, setSymbols] = useState<string[]>([])
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const loadWatchlist = useCallback(async () => {
    try {
      const res = await fetch("/api/watchlist")
      if (!res.ok) throw new Error("load failed")
      const data: string[] = await res.json()
      setSymbols(data)
    } catch {
      toast.error("Failed to load watchlist")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadWatchlist()
  }, [loadWatchlist])

  async function addSymbol(ticker: string) {
    const up = ticker.toUpperCase()
    if (symbols.includes(up)) {
      toast.info(`${up} is already on your watchlist`)
      return
    }
    try {
      const res = await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbol: up }),
      })
      if (!res.ok) throw new Error("add failed")
      const updated: string[] = await res.json()
      setSymbols(updated)
      toast.success(`${up} added to watchlist`)
    } catch {
      toast.error("Failed to add symbol")
    }
  }

  async function removeSymbol(sym: string) {
    try {
      const res = await fetch(`/api/watchlist/${encodeURIComponent(sym)}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("remove failed")
      setSymbols((prev) => prev.filter((s) => s !== sym))
      if (selectedSymbol === sym) setSelectedSymbol(null)
      toast.success(`${sym} removed from watchlist`)
    } catch {
      toast.error("Failed to remove symbol")
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-pulse text-muted-foreground text-sm">Loading watchlist…</div>
      </div>
    )
  }

  if (symbols.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center">
        <div>
          <h1 className="text-2xl font-bold">Watchlist</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Add symbols to track quotes and charts.
          </p>
        </div>
        <SymbolSearch
          onSelect={(ticker) => addSymbol(ticker)}
          placeholder="Search for a symbol to add…"
        />
      </div>
    )
  }

  if (selectedSymbol) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedSymbol(null)}
            className="gap-1"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <h1 className="text-xl font-bold">{selectedSymbol}</h1>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <CandlestickChart symbol={selectedSymbol} />
          </div>
          <div>
            <QuoteCard symbol={selectedSymbol} />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-bold">Watchlist</h1>
        <SymbolSearch
          onSelect={(ticker) => addSymbol(ticker)}
          placeholder="Add symbol…"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {symbols.map((sym) => (
          <div key={sym} className="relative group">
            <button
              className="w-full text-left"
              onClick={() => setSelectedSymbol(sym)}
            >
              <QuoteCard symbol={sym} />
            </button>
            <button
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10 rounded-full bg-background border p-1 hover:bg-destructive hover:text-destructive-foreground"
              onClick={(e) => {
                e.stopPropagation()
                removeSymbol(sym)
              }}
              aria-label={`Remove ${sym} from watchlist`}
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
