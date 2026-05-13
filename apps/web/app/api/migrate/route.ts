import { NextRequest, NextResponse } from "next/server"
import { db } from "@lankamerica/db"
import { sql as drizzleSql } from "drizzle-orm"

export async function POST(req: NextRequest) {
  const seedPassword = process.env.SEED_PASSWORD
  if (!seedPassword) {
    return NextResponse.json({ error: "SEED_PASSWORD not configured" }, { status: 500 })
  }

  const { token } = await req.json()
  if (token !== seedPassword) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // CREATE TYPE doesn't support IF NOT EXISTS — use DO block with exception handler
  const enumStatements = [
    `DO $$ BEGIN CREATE TYPE account_transaction_type AS ENUM ('deposit','withdrawal','transfer_to_fund','transfer_from_fund','dividend'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
    `DO $$ BEGIN CREATE TYPE risk_profile AS ENUM ('conservative','moderate','aggressive','very_aggressive'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
    `DO $$ BEGIN CREATE TYPE automation_mode AS ENUM ('manual','rules_engine','ai_driven'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
    `DO $$ BEGIN CREATE TYPE position_transaction_type AS ENUM ('buy','sell','dividend_reinvest','option_buy','option_sell','option_expire','option_exercise'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
    `DO $$ BEGIN CREATE TYPE contract_type AS ENUM ('call','put'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
    `DO $$ BEGIN CREATE TYPE option_status AS ENUM ('open','closed','expired','exercised'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
    `DO $$ BEGIN CREATE TYPE automation_proposal_status AS ENUM ('pending','approved','rejected'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
    `DO $$ BEGIN CREATE TYPE conversation_role AS ENUM ('user','assistant'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  ]

  const tableStatements = [
    `CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email TEXT NOT NULL UNIQUE,
      hashed_password TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS accounts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      cash_balance NUMERIC(20,6) NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      CONSTRAINT cash_balance_non_negative CHECK (cash_balance >= 0)
    )`,
    `CREATE TABLE IF NOT EXISTS account_transactions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      type account_transaction_type NOT NULL,
      amount NUMERIC(20,6) NOT NULL,
      note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS funds (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT,
      risk_profile risk_profile NOT NULL DEFAULT 'moderate',
      automation_mode automation_mode NOT NULL DEFAULT 'manual',
      strategy_tags TEXT[] NOT NULL DEFAULT '{}',
      cash_balance NUMERIC(20,6) NOT NULL DEFAULT 0,
      ai_driven_acknowledged_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      CONSTRAINT fund_cash_balance_non_negative CHECK (cash_balance >= 0)
    )`,
    `CREATE TABLE IF NOT EXISTS positions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
      symbol TEXT NOT NULL,
      shares NUMERIC(20,8) NOT NULL DEFAULT 0,
      average_cost_basis NUMERIC(20,6) NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS position_transactions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
      symbol TEXT NOT NULL,
      type position_transaction_type NOT NULL,
      shares NUMERIC(20,8) NOT NULL,
      price_per_share NUMERIC(20,6) NOT NULL,
      total_value NUMERIC(20,6) NOT NULL,
      fees NUMERIC(20,6) NOT NULL DEFAULT 0,
      note TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS option_positions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
      underlying_symbol TEXT NOT NULL,
      contract_type contract_type NOT NULL,
      strike NUMERIC(20,6) NOT NULL,
      expiration_date TEXT NOT NULL,
      contracts NUMERIC(10,0) NOT NULL,
      premium_paid NUMERIC(20,6) NOT NULL,
      current_premium NUMERIC(20,6),
      status option_status NOT NULL DEFAULT 'open',
      greeks_snapshot JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS automation_rules (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      condition_json JSONB NOT NULL,
      action_json JSONB NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT true,
      last_triggered_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS automation_proposals (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
      proposed_action_json JSONB NOT NULL,
      reasoning TEXT NOT NULL,
      status automation_proposal_status NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS portfolio_snapshots (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
      snapshot_date TEXT NOT NULL,
      total_value NUMERIC(20,6) NOT NULL DEFAULT 0,
      cash_balance NUMERIC(20,6) NOT NULL DEFAULT 0,
      invested_value NUMERIC(20,6) NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS advisor_conversations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      fund_id UUID NOT NULL REFERENCES funds(id) ON DELETE CASCADE,
      role conversation_role NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS quotes (
      symbol TEXT PRIMARY KEY,
      price NUMERIC(20,6) NOT NULL,
      change NUMERIC(20,6),
      change_pct NUMERIC(10,4),
      volume BIGINT,
      market_cap NUMERIC(30,2),
      pe_ratio NUMERIC(10,4),
      eps NUMERIC(10,4),
      dividend_yield NUMERIC(10,6),
      beta NUMERIC(10,6),
      week_52_high NUMERIC(20,6),
      week_52_low NUMERIC(20,6),
      fetched_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS candles (
      symbol TEXT NOT NULL,
      time TIMESTAMPTZ NOT NULL,
      open NUMERIC(20,6) NOT NULL,
      high NUMERIC(20,6) NOT NULL,
      low NUMERIC(20,6) NOT NULL,
      close NUMERIC(20,6) NOT NULL,
      volume BIGINT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS intelligence_conversations (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`,
    `CREATE TABLE IF NOT EXISTS watchlist_symbols (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      symbol TEXT NOT NULL,
      added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      CONSTRAINT watchlist_user_symbol UNIQUE (user_id, symbol)
    )`,
  ]

  for (const stmt of [...enumStatements, ...tableStatements]) {
    await db.execute(drizzleSql.raw(stmt))
  }

  return NextResponse.json({ ok: true, tables: tableStatements.length, enums: enumStatements.length })
}
