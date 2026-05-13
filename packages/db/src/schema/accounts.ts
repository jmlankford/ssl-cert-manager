import {
  check,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"
import { users } from "./users"

export const accountTransactionTypeEnum = pgEnum("account_transaction_type", [
  "deposit",
  "withdrawal",
  "transfer_to_fund",
  "transfer_from_fund",
  "dividend",
])

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    currency: text("currency").notNull().default("USD"),
    cashBalance: numeric("cash_balance", { precision: 20, scale: 6 })
      .notNull()
      .default("0"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("cash_balance_non_negative", sql`${table.cashBalance} >= 0`),
  ]
)

export const accountTransactions = pgTable("account_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  type: accountTransactionTypeEnum("type").notNull(),
  amount: numeric("amount", { precision: 20, scale: 6 }).notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export type Account = typeof accounts.$inferSelect
export type NewAccount = typeof accounts.$inferInsert
export type AccountTransaction = typeof accountTransactions.$inferSelect
export type NewAccountTransaction = typeof accountTransactions.$inferInsert
