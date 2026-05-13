import {
  bigint,
  numeric,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core"

export const quotes = pgTable("quotes", {
  symbol: text("symbol").primaryKey(),
  price: numeric("price", { precision: 20, scale: 6 }).notNull(),
  change: numeric("change", { precision: 20, scale: 6 }),
  changePct: numeric("change_pct", { precision: 10, scale: 4 }),
  volume: bigint("volume", { mode: "number" }),
  marketCap: numeric("market_cap", { precision: 30, scale: 2 }),
  peRatio: numeric("pe_ratio", { precision: 10, scale: 4 }),
  eps: numeric("eps", { precision: 10, scale: 4 }),
  dividendYield: numeric("dividend_yield", { precision: 10, scale: 6 }),
  beta: numeric("beta", { precision: 10, scale: 6 }),
  week52High: numeric("week_52_high", { precision: 20, scale: 6 }),
  week52Low: numeric("week_52_low", { precision: 20, scale: 6 }),
  fetchedAt: timestamp("fetched_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

// Candles table uses native Postgres declarative partitioning by month.
// The parent table is unpartitioned here; partitions are created via raw SQL migration.
// Each partition covers one calendar month: candles_y2024m01, candles_y2024m02, etc.
export const candles = pgTable("candles", {
  symbol: text("symbol").notNull(),
  time: timestamp("time", { withTimezone: true }).notNull(),
  open: numeric("open", { precision: 20, scale: 6 }).notNull(),
  high: numeric("high", { precision: 20, scale: 6 }).notNull(),
  low: numeric("low", { precision: 20, scale: 6 }).notNull(),
  close: numeric("close", { precision: 20, scale: 6 }).notNull(),
  volume: bigint("volume", { mode: "number" }).notNull(),
})

export const intelligenceConversations = pgTable("intelligence_conversations", {
  id: text("id").primaryKey(),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export type Quote = typeof quotes.$inferSelect
export type NewQuote = typeof quotes.$inferInsert
export type Candle = typeof candles.$inferSelect
export type NewCandle = typeof candles.$inferInsert
export type IntelligenceConversation = typeof intelligenceConversations.$inferSelect
