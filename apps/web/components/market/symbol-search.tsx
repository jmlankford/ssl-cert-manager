"use client"

import { useEffect, useRef, useState } from "react"
import { Input } from "@/components/ui/input"
import { Loader2 } from "lucide-react"

interface SearchResult {
  ticker: string
  name: string
  exchange: string
}

interface SymbolSearchProps {
  onSelect: (ticker: string, name: string) => void
  placeholder?: string
}

function rankResults(query: string, results: SearchResult[]): SearchResult[] {
  const q = query.trim().toUpperCase();

  const scored = results.map((result) => {
    const ticker = result.ticker.toUpperCase();
    const name = result.name.toUpperCase();
    const nameFirstWord = name.split(/[\s&,]/)[0];

    let score: number;

    if (ticker === q) {
      score = 0; // Exact ticker match — always first
    } else if (nameFirstWord === q) {
      score = 1; // First word of company name matches exactly
    } else if (ticker.startsWith(q)) {
      score = 2; // Ticker starts with query
    } else if (name.startsWith(q)) {
      score = 3; // Company name starts with query
    } else if (ticker.includes(q)) {
      score = 4; // Ticker contains query anywhere
    } else {
      score = 5; // Company name contains query anywhere — lowest priority
    }

    return { ...result, _score: score };
  });

  return scored
    .sort((a, b) => {
      if (a._score !== b._score) return a._score - b._score;
      return a.ticker.localeCompare(b.ticker); // Alphabetical within same tier
    })
    .map(({ _score, ...result }) => result); // Strip the score before returning
}

export function SymbolSearch({ onSelect, placeholder = "Search symbols…" }: SymbolSearchProps) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [validating, setValidating] = useState(false)
  const [open, setOpen] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    const trimmed = query.trim()
    if (trimmed.length === 0) {
      setResults([])
      setOpen(false)
      setNotFound(false)
      return
    }

    debounceRef.current = setTimeout(async () => {
      // Cancel any in-flight request
      if (abortRef.current) abortRef.current.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setSearching(true)
      setNotFound(false)
      try {
        const res = await fetch(
          `/api/market/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        )
        if (!res.ok) throw new Error("search failed")
        const data: SearchResult[] = await res.json()
        const ranked = rankResults(trimmed, data)
        setResults(ranked)
        setOpen(true)
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return
        setResults([])
        setOpen(true)
      } finally {
        setSearching(false)
      }
    }, 200)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  async function handleEnter() {
    const trimmed = query.trim().toUpperCase()
    if (!trimmed) return

    // If there's an exact match in current results, use it directly
    const exact = results.find((r) => r.ticker.toUpperCase() === trimmed)
    if (exact) {
      handleSelect(exact.ticker, exact.name)
      return
    }

    // Otherwise validate the symbol via quote API
    setValidating(true)
    setNotFound(false)
    try {
      const res = await fetch(`/api/market/quote?symbol=${encodeURIComponent(trimmed)}`)
      if (!res.ok) {
        setNotFound(true)
        return
      }
      handleSelect(trimmed, trimmed)
    } catch {
      setNotFound(true)
    } finally {
      setValidating(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      setOpen(false)
      setQuery("")
      setNotFound(false)
    } else if (e.key === "Enter") {
      e.preventDefault()
      handleEnter()
    }
  }

  function handleSelect(ticker: string, name: string) {
    onSelect(ticker, name)
    setQuery("")
    setResults([])
    setOpen(false)
    setNotFound(false)
  }

  const isLoading = searching || validating

  return (
    <div ref={wrapperRef} className="relative w-full max-w-sm">
      <div className="relative">
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setNotFound(false)
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="pr-8"
        />
        {isLoading && (
          <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>
      {notFound && (
        <p className="mt-1 text-xs text-destructive px-1">Symbol not found</p>
      )}
      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md">
          {results.length === 0 ? (
            <div className="px-3 py-2 text-sm text-muted-foreground">No results</div>
          ) : (
            <ul className="max-h-60 overflow-auto py-1">
              {results.map((r) => (
                <li key={r.ticker}>
                  <button
                    className="w-full text-left px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSelect(r.ticker, r.name)}
                  >
                    <span className="font-semibold">{r.ticker}</span>
                    <span className="ml-2 text-muted-foreground truncate">{r.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
