export const RiskProfile = {
  CONSERVATIVE: "conservative",
  MODERATE: "moderate",
  AGGRESSIVE: "aggressive",
  VERY_AGGRESSIVE: "very_aggressive",
} as const
export type RiskProfile = (typeof RiskProfile)[keyof typeof RiskProfile]

export const AutomationMode = {
  MANUAL: "manual",
  RULES_ENGINE: "rules_engine",
  AI_DRIVEN: "ai_driven",
} as const
export type AutomationMode = (typeof AutomationMode)[keyof typeof AutomationMode]

export const AccountTransactionType = {
  DEPOSIT: "deposit",
  WITHDRAWAL: "withdrawal",
  TRANSFER_TO_FUND: "transfer_to_fund",
  TRANSFER_FROM_FUND: "transfer_from_fund",
  DIVIDEND: "dividend",
} as const
export type AccountTransactionType = (typeof AccountTransactionType)[keyof typeof AccountTransactionType]

export const FundTransactionType = {
  TRANSFER_IN: "transfer_in",
  TRANSFER_OUT: "transfer_out",
} as const
export type FundTransactionType = (typeof FundTransactionType)[keyof typeof FundTransactionType]

export const PositionTransactionType = {
  BUY: "buy",
  SELL: "sell",
  DIVIDEND_REINVEST: "dividend_reinvest",
  OPTION_BUY: "option_buy",
  OPTION_SELL: "option_sell",
  OPTION_EXPIRE: "option_expire",
  OPTION_EXERCISE: "option_exercise",
} as const
export type PositionTransactionType = (typeof PositionTransactionType)[keyof typeof PositionTransactionType]

export const ContractType = {
  CALL: "call",
  PUT: "put",
} as const
export type ContractType = (typeof ContractType)[keyof typeof ContractType]

export const OptionStatus = {
  OPEN: "open",
  CLOSED: "closed",
  EXPIRED: "expired",
  EXERCISED: "exercised",
} as const
export type OptionStatus = (typeof OptionStatus)[keyof typeof OptionStatus]

export const AutomationProposalStatus = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const
export type AutomationProposalStatus = (typeof AutomationProposalStatus)[keyof typeof AutomationProposalStatus]

export const ConversationRole = {
  USER: "user",
  ASSISTANT: "assistant",
} as const
export type ConversationRole = (typeof ConversationRole)[keyof typeof ConversationRole]
