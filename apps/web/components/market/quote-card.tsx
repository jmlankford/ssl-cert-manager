"use client"

import { useEffect, useState, useCallback } from "react"
import { Card, CardHeader, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { TooltipProvider } from "@/components/ui/tooltip"
import { MetricTooltip } from "./metric-tooltip"
import { formatCurrency, formatPercent, formatNumber } from "@/lib/utils"

interface QuoteData {
  symbol: string
  price: number
  change: number
  changePct: number
  volume: number
  marketCap: number | null
  peRatio: number | null
  eps: number | null
  dividendYield: number | null
  beta: number | null
  week52High: number | null
  week52Low: number | null
  fetchedAt: string
}

interface QuoteCardProps {
  symbol: string
}

function formatLargeNumber(n: number | null): string {
  if (n === null) return "—"
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`
  return formatCurrency(n)
}

export function QuoteCard({ symbol }: QuoteCardProps) {
  const [data, setData] = useState<QuoteData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const fetchQuote = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      const res = await fetch(`/api/market/quote?symbol=${encodeURIComponent(symbol)}`)
      if (!res.ok) throw new Error("fetch failed")
      const json = await res.json()
      setData(json)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [symbol])

  useEffect(() => {
    fetchQuote()
  }, [fetchQuote])

  if (loading) {
    return (
      <Card className="w-full">
        <CardHeader className="pb-2">
          <div className="animate-pulse space-y-2">
            <div className="h-6 w-24 bg-muted rounded" />
            <div className="h-8 w-32 bg-muted rounded" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse grid grid-cols-2 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-1">
                <div className="h-3 w-20 bg-muted rounded" />
                <div className="h-4 w-16 bg-muted rounded" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error || !data) {
    return (
      <Card className="w-full">
        <CardContent className="flex flex-col items-center justify-center py-8 gap-3">
          <p className="text-sm text-muted-foreground">Data temporarily unavailable</p>
          <Button variant="outline" size="sm" onClick={fetchQuote}>
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  const isPositive = data.change >= 0

  const metrics = [
    {
      label: "Volume",
      value: formatNumber(data.volume),
      explanation:
        "Total shares traded today. High volume often confirms price moves — low volume moves can be less reliable.",
    },
    {
      label: "Market Cap",
      value: formatLargeNumber(data.marketCap),
      explanation:
        "Total market value of all outstanding shares. Large-cap companies (>$10B) are typically more stable; small-caps (<$2B) carry more risk but higher growth potential.",
    },
    {
      label: "P/E Ratio",
      value: data.peRatio !== null ? data.peRatio.toFixed(2) : "—",
      explanation:
        "Price divided by earnings per share. A higher P/E means investors are paying more for each dollar of earnings — often because they expect strong future growth. Compare to sector peers, not in isolation.",
    },
    {
      label: "EPS (TTM)",
      value: data.eps !== null ? formatCurrency(data.eps) : "—",
      explanation:
        "Earnings Per Share — the company's profit divided by shares outstanding, over the trailing 12 months. Higher is better, but context matters: a growing EPS trend beats a high static number.",
    },
    {
      label: "Dividend Yield",
      value: data.dividendYield !== null ? `${(data.dividendYield * 100).toFixed(2)}%` : "—",
      explanation:
        "The annual dividend payment as a percentage of the current stock price. A 3% yield means you earn $3 per year for every $100 invested, just for holding the stock. Not all great companies pay dividends.",
    },
    {
      label: "Beta",
      value: data.beta !== null ? data.beta.toFixed(2) : "—",
      explanation:
        "Measures how much this stock moves relative to the S&P 500. A beta of 1.2 means it tends to move 20% more than the market — up and down. Beta > 1 = more volatile. Beta < 1 = less volatile. Beta < 0 = moves opposite to market (rare).",
    },
    {
      label: "52-Week High",
      value: data.week52High !== null ? formatCurrency(data.week52High) : "—",
      explanation:
        "The highest price this stock traded at over the past 52 weeks. Trading near the high can mean strong momentum — or it can mean the stock is stretched. Context matters.",
    },
    {
      label: "52-Week Low",
      value: data.week52Low !== null ? formatCurrency(data.week52Low) : "—",
      explanation:
        "The lowest price this stock traded at over the past 52 weeks. Near the low can mean distress — or a buying opportunity. Understand WHY before acting.",
    },
  ]

  return (
    <TooltipProvider>
      <Card className="w-full">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                {symbol}
              </div>
              <div className="text-3xl font-bold mt-1">{formatCurrency(data.price)}</div>
            </div>
            <div
              className={`text-right text-sm font-medium ${
                isPositive ? "text-green-500" : "text-red-500"
              }`}
            >
              <div>{isPositive ? "+" : ""}{formatCurrency(data.change)}</div>
              <div>{formatPercent(data.changePct)}</div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3">
            {metrics.map(({ label, value, explanation }) => (
              <div key={label} className="flex flex-col gap-0.5">
                <MetricTooltip explanation={explanation}>
                  <span className="text-xs text-muted-foreground">{label}</span>
                </MetricTooltip>
                <span className="text-sm font-medium">{value}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </TooltipProvider>
  )
}
