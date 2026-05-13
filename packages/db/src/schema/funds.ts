import {
  boolean,
  check,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"
import { accounts } from "./accounts"

export const riskProfileEnum = pgEnum("risk_profile", [
  "conservative",
  "moderate",
  "aggressive",
  "very_aggressive",
])

export const automationModeEnum = pgEnum("automation_mode", [
  "manual",
  "rules_engine",
  "ai_driven",
])

export const funds = pgTable(
  "funds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    riskProfile: riskProfileEnum("risk_profile").notNull().default("moderate"),
    automationMode: automationModeEnum("automation_mode")
      .notNull()
      .default("manual"),
    strategyTags: text("strategy_tags").array().notNull().default(sql`'{}'`),
    cashBalance: numeric("cash_balance", { precision: 20, scale: 6 })
      .notNull()
      .default("0"),
    aiDrivenAcknowledgedAt: timestamp("ai_driven_acknowledged_at", {
      withTimezone: true,
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("fund_cash_balance_non_negative", sql`${table.cashBalance} >= 0`),
  ]
)

export const positionTransactionTypeEnum = pgEnum("position_transaction_type", [
  "buy",
  "sell",
  "dividend_reinvest",
  "option_buy",
  "option_sell",
  "option_expire",
  "option_exercise",
])

export const positions = pgTable("positions", {
  id: uuid("id").primaryKey().defaultRandom(),
  fundId: uuid("fund_id")
    .notNull()
    .references(() => funds.id, { onDelete: "cascade" }),
  symbol: text("symbol").notNull(),
  shares: numeric("shares", { precision: 20, scale: 8 }).notNull().default("0"),
  averageCostBasis: numeric("average_cost_basis", { precision: 20, scale: 6 })
    .notNull()
    .default("0"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const positionTransactions = pgTable("position_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  fundId: uuid("fund_id")
    .notNull()
    .references(() => funds.id, { onDelete: "cascade" }),
  symbol: text("symbol").notNull(),
  type: positionTransactionTypeEnum("type").notNull(),
  shares: numeric("shares", { precision: 20, scale: 8 }).notNull(),
  pricePerShare: numeric("price_per_share", { precision: 20, scale: 6 }).notNull(),
  totalValue: numeric("total_value", { precision: 20, scale: 6 }).notNull(),
  fees: numeric("fees", { precision: 20, scale: 6 }).notNull().default("0"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const contractTypeEnum = pgEnum("contract_type", ["call", "put"])
export const optionStatusEnum = pgEnum("option_status", [
  "open",
  "closed",
  "expired",
  "exercised",
])

export const optionPositions = pgTable("option_positions", {
  id: uuid("id").primaryKey().defaultRandom(),
  fundId: uuid("fund_id")
    .notNull()
    .references(() => funds.id, { onDelete: "cascade" }),
  underlyingSymbol: text("underlying_symbol").notNull(),
  contractType: contractTypeEnum("contract_type").notNull(),
  strike: numeric("strike", { precision: 20, scale: 6 }).notNull(),
  expirationDate: text("expiration_date").notNull(),
  contracts: numeric("contracts", { precision: 10, scale: 0 }).notNull(),
  premiumPaid: numeric("premium_paid", { precision: 20, scale: 6 }).notNull(),
  currentPremium: numeric("current_premium", { precision: 20, scale: 6 }),
  status: optionStatusEnum("status").notNull().default("open"),
  greeksSnapshot: jsonb("greeks_snapshot"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const automationRules = pgTable("automation_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  fundId: uuid("fund_id")
    .notNull()
    .references(() => funds.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  conditionJson: jsonb("condition_json").notNull(),
  actionJson: jsonb("action_json").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  lastTriggeredAt: timestamp("last_triggered_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const automationProposalStatusEnum = pgEnum(
  "automation_proposal_status",
  ["pending", "approved", "rejected"]
)

export const automationProposals = pgTable("automation_proposals", {
  id: uuid("id").primaryKey().defaultRandom(),
  fundId: uuid("fund_id")
    .notNull()
    .references(() => funds.id, { onDelete: "cascade" }),
  proposedActionJson: jsonb("proposed_action_json").notNull(),
  reasoning: text("reasoning").notNull(),
  status: automationProposalStatusEnum("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const portfolioSnapshots = pgTable("portfolio_snapshots", {
  id: uuid("id").primaryKey().defaultRandom(),
  fundId: uuid("fund_id")
    .notNull()
    .references(() => funds.id, { onDelete: "cascade" }),
  snapshotDate: text("snapshot_date").notNull(),
  totalValue: numeric("total_value", { precision: 20, scale: 6 })
    .notNull()
    .default("0"),
  cashBalance: numeric("cash_balance", { precision: 20, scale: 6 })
    .notNull()
    .default("0"),
  investedValue: numeric("invested_value", { precision: 20, scale: 6 })
    .notNull()
    .default("0"),
})

export const conversationRoleEnum = pgEnum("conversation_role", [
  "user",
  "assistant",
])

export const advisorConversations = pgTable("advisor_conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  fundId: uuid("fund_id")
    .notNull()
    .references(() => funds.id, { onDelete: "cascade" }),
  role: conversationRoleEnum("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export type Fund = typeof funds.$inferSelect
export type NewFund = typeof funds.$inferInsert
export type Position = typeof positions.$inferSelect
export type NewPosition = typeof positions.$inferInsert
export type PositionTransaction = typeof positionTransactions.$inferSelect
export type NewPositionTransaction = typeof positionTransactions.$inferInsert
export type OptionPosition = typeof optionPositions.$inferSelect
export type NewOptionPosition = typeof optionPositions.$inferInsert
export type AutomationRule = typeof automationRules.$inferSelect
export type NewAutomationRule = typeof automationRules.$inferInsert
export type AutomationProposal = typeof automationProposals.$inferSelect
export type NewAutomationProposal = typeof automationProposals.$inferInsert
export type PortfolioSnapshot = typeof portfolioSnapshots.$inferSelect
export type AdvisorConversation = typeof advisorConversations.$inferSelect
