"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { Button } from "@/components/ui/button"

interface CandleBar {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

interface CandlestickChartProps {
  symbol: string
}

type RangeKey = "1M" | "3M" | "6M" | "1Y" | "2Y"

const RANGE_BARS: Record<RangeKey, number> = {
  "1M": 30,
  "3M": 90,
  "6M": 180,
  "1Y": 365,
  "2Y": 730,
}

function fmtPrice(n: number) {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function fmtVolume(v: number) {
  return v.toLocaleString("en-US")
}

export function CandlestickChart({ symbol }: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const legendRef = useRef<HTMLDivElement>(null)
  const chartInstanceRef = useRef<{ remove: () => void } | null>(null)
  const [allBars, setAllBars] = useState<CandleBar[]>([])
  const [range, setRange] = useState<RangeKey>("1Y")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const fetchCandles = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      const res = await fetch(
        `/api/market/candles?symbol=${encodeURIComponent(symbol)}&timeframe=1D`
      )
      if (!res.ok) throw new Error("fetch failed")
      const bars: CandleBar[] = await res.json()
      setAllBars(bars)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [symbol])

  useEffect(() => {
    fetchCandles()
  }, [fetchCandles])

  useEffect(() => {
    if (loading || error || !containerRef.current || allBars.length === 0) return

    let cancelled = false

    async function buildChart() {
      const lc = await import("lightweight-charts")
      if (cancelled || !containerRef.current) return

      if (chartInstanceRef.current) {
        chartInstanceRef.current.remove()
        chartInstanceRef.current = null
      }

      const isDark = document.documentElement.classList.contains("dark")
      const bg = isDark ? "#09090b" : "#ffffff"
      const textColor = isDark ? "#a1a1aa" : "#52525b"
      const gridColor = isDark ? "#27272a" : "#e4e4e7"
      const mutedColor = isDark ? "#71717a" : "#a1a1aa"

      const chart = lc.createChart(containerRef.current!, {
        width: containerRef.current!.clientWidth,
        height: 400,
        layout: {
          background: { color: bg },
          textColor,
        },
        grid: {
          vertLines: { color: gridColor },
          horzLines: { color: gridColor },
        },
        crosshair: { mode: 1 },
        rightPriceScale: { borderColor: gridColor },
        timeScale: { borderColor: gridColor, timeVisible: true },
      })

      chartInstanceRef.current = chart

      const candleSeries = chart.addSeries(lc.CandlestickSeries, {
        upColor: "#22c55e",
        downColor: "#ef4444",
        borderUpColor: "#22c55e",
        borderDownColor: "#ef4444",
        wickUpColor: "#22c55e",
        wickDownColor: "#ef4444",
      })

      const volumeSeries = chart.addSeries(lc.HistogramSeries, {
        priceScaleId: "volume",
        priceFormat: { type: "volume" as const },
      })

      chart.priceScale("volume").applyOptions({
        scaleMargins: { top: 0.8, bottom: 0 },
      })

      const sliced = allBars.slice(-RANGE_BARS[range])

      candleSeries.setData(
        sliced.map((b) => ({
          time: b.time as unknown as import("lightweight-charts").Time,
          open: b.open,
          high: b.high,
          low: b.low,
          close: b.close,
        }))
      )

      volumeSeries.setData(
        sliced.map((b) => ({
          time: b.time as unknown as import("lightweight-charts").Time,
          value: b.volume,
          color: b.close >= b.open ? "#22c55e66" : "#ef444466",
        }))
      )

      chart.timeScale().fitContent()

      // Build time→bar lookup so crosshair can retrieve full OHLCV reliably
      const barByTime = new Map<number, CandleBar>()
      for (const b of sliced) barByTime.set(b.time, b)

      // Floating legend: update DOM directly to avoid React re-renders at 60fps
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      chart.subscribeCrosshairMove((param: any) => {
        const legend = legendRef.current
        if (!legend) return

        if (!param || !param.time) {
          legend.style.opacity = "0"
          return
        }

        const bar = barByTime.get(param.time as number)
        if (!bar) {
          legend.style.opacity = "0"
          return
        }

        const isUp = bar.close >= bar.open
        const color = isUp ? "#22c55e" : "#ef4444"

        legend.style.opacity = "1"
        legend.innerHTML =
          `<span style="color:${color}; display:flex; gap:10px; flex-wrap:wrap;">` +
          `<span><span style="color:${mutedColor}">O</span> ${fmtPrice(bar.open)}</span>` +
          `<span><span style="color:${mutedColor}">H</span> ${fmtPrice(bar.high)}</span>` +
          `<span><span style="color:${mutedColor}">L</span> ${fmtPrice(bar.low)}</span>` +
          `<span><span style="color:${mutedColor}">C</span> ${fmtPrice(bar.close)}</span>` +
          `<span><span style="color:${mutedColor}">Vol</span> ${fmtVolume(bar.volume)}</span>` +
          `</span>`
      })

      const handleResize = () => {
        if (containerRef.current && !cancelled) {
          chart.applyOptions({ width: containerRef.current.clientWidth })
        }
      }
      window.addEventListener("resize", handleResize)

      return () => {
        window.removeEventListener("resize", handleResize)
      }
    }

    let cleanupFn: (() => void) | undefined

    buildChart().then((fn) => {
      cleanupFn = fn
    })

    return () => {
      cancelled = true
      cleanupFn?.()
      if (chartInstanceRef.current) {
        chartInstanceRef.current.remove()
        chartInstanceRef.current = null
      }
    }
  }, [allBars, range, loading, error])

  if (loading) {
    return (
      <div className="w-full h-[400px] flex items-center justify-center bg-muted/20 rounded-lg animate-pulse">
        <span className="text-sm text-muted-foreground">Loading chart…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="w-full h-[400px] flex flex-col items-center justify-center bg-muted/20 rounded-lg gap-3">
        <p className="text-sm text-muted-foreground">Data temporarily unavailable</p>
        <Button variant="outline" size="sm" onClick={fetchCandles}>
          Retry
        </Button>
      </div>
    )
  }

  return (
    <div className="w-full space-y-2">
      {/* Range selector */}
      <div className="flex justify-end gap-1">
        {(Object.keys(RANGE_BARS) as RangeKey[]).map((r) => (
          <Button
            key={r}
            variant={range === r ? "default" : "ghost"}
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => setRange(r)}
          >
            {r}
          </Button>
        ))}
      </div>
      {/* Chart container — relative so the floating legend overlay can be absolute */}
      <div ref={containerRef} className="w-full h-[400px] relative">
        <div
          ref={legendRef}
          style={{
            position: "absolute",
            top: 8,
            left: 8,
            zIndex: 10,
            opacity: 0,
            pointerEvents: "none",
            fontSize: "12px",
            fontFamily: "ui-monospace, monospace",
            fontVariantNumeric: "tabular-nums",
            transition: "opacity 0.1s",
          }}
        />
      </div>
    </div>
  )
}
