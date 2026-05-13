import { pgTable, text, timestamp, uuid, unique } from "drizzle-orm/pg-core"
import { users } from "./users"

export const watchlistSymbols = pgTable("watchlist_symbols", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  symbol: text("symbol").notNull(),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  unique("watchlist_user_symbol").on(table.userId, table.symbol)
])

export type WatchlistSymbol = typeof watchlistSymbols.$inferSelect
