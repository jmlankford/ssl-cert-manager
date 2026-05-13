export interface YahooQuoteData {
  price: number
  change: number
  changePct: number
  volume: number | null
  marketCap: number | null
  peRatio: number | null
  eps: number | null
  dividendYield: number | null
  beta: number | null
  week52High: number | null
  week52Low: number | null
}

export interface YahooCandleBar {
  time: Date
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface YahooSearchResult {
  ticker: string
  name: string
  exchange: string
}

export async function yahooQuote(symbol: string): Promise<YahooQuoteData> {
  // yahoo-finance2 is a server external — never bundled by webpack.
  // Cast to any: the TS type for the default export is the class constructor,
  // not the singleton instance, causing "this context" overload errors on every
  // method call. The cast is intentional and scoped to this one variable.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const yf = (await import("yahoo-finance2")).default as any
  const result = await yf.quote(symbol)

  return {
    price: result.regularMarketPrice ?? 0,
    change: result.regularMarketChange ?? 0,
    changePct: result.regularMarketChangePercent ?? 0,
    volume: result.regularMarketVolume ?? null,
    marketCap: result.marketCap ?? null,
    peRatio: result.trailingPE ?? null,
    eps: result.epsTrailingTwelveMonths ?? null,
    dividendYield: result.trailingAnnualDividendYield ?? null,
    beta: result.beta ?? null,
    week52High: result.fiftyTwoWeekHigh ?? null,
    week52Low: result.fiftyTwoWeekLow ?? null,
  }
}

export async function yahooSearch(query: string): Promise<YahooSearchResult[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const yf = (await import("yahoo-finance2")).default as any
  const result = await yf.search(query, { newsCount: 0, quotesCount: 10 })
  if (!result?.quotes) return []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return result.quotes.flatMap((q: any) => {
    if (!q.symbol || q.quoteType === "NONE") return []
    return [{
      ticker: q.symbol as string,
      name: (q.shortname ?? q.longname ?? q.symbol) as string,
      exchange: (q.exchDisp ?? q.exchange ?? "") as string,
    }]
  })
}

export async function yahooHistory(
  symbol: string,
  startDate: Date,
  endDate: Date
): Promise<YahooCandleBar[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const yf = (await import("yahoo-finance2")).default as any
  const results = await yf.historical(symbol, {
    period1: startDate,
    period2: endDate,
    interval: "1d",
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return results.map((bar: any) => ({
    time: bar.date,
    open: bar.open,
    high: bar.high,
    low: bar.low,
    close: bar.close,
    volume: bar.volume,
  }))
}
