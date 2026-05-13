import type {
  RiskProfile,
  AutomationMode,
  AccountTransactionType,
  PositionTransactionType,
  ContractType,
  OptionStatus,
  AutomationProposalStatus,
  ConversationRole,
} from "./enums"

export interface User {
  id: string
  email: string
  createdAt: Date
}

export interface Account {
  id: string
  userId: string
  name: string
  currency: string
  cashBalance: string
  createdAt: Date
}

export interface AccountTransaction {
  id: string
  accountId: string
  type: AccountTransactionType
  amount: string
  note: string | null
  createdAt: Date
}

export interface Fund {
  id: string
  accountId: string
  name: string
  description: string | null
  riskProfile: RiskProfile
  automationMode: AutomationMode
  strategyTags: string[]
  cashBalance: string
  createdAt: Date
}

export interface Position {
  id: string
  fundId: string
  symbol: string
  shares: string
  averageCostBasis: string
  createdAt: Date
}

export interface PositionTransaction {
  id: string
  fundId: string
  symbol: string
  type: PositionTransactionType
  shares: string
  pricePerShare: string
  totalValue: string
  fees: string
  note: string | null
  createdAt: Date
}

export interface OptionPosition {
  id: string
  fundId: string
  underlyingSymbol: string
  contractType: ContractType
  strike: string
  expirationDate: string
  contracts: number
  premiumPaid: string
  currentPremium: string | null
  status: OptionStatus
  greeksSnapshot: Record<string, unknown> | null
  createdAt: Date
}

export interface Quote {
  symbol: string
  price: string
  change: string | null
  changePct: string | null
  volume: number | null
  marketCap: string | null
  peRatio: string | null
  eps: string | null
  dividendYield: string | null
  beta: string | null
  week52High: string | null
  week52Low: string | null
  fetchedAt: Date
}

export interface PortfolioSnapshot {
  id: string
  fundId: string
  snapshotDate: string
  totalValue: string
  cashBalance: string
  investedValue: string
}

export interface AdvisorConversation {
  id: string
  fundId: string
  role: ConversationRole
  content: string
  createdAt: Date
}

export interface IntelligenceConversation {
  id: string
  role: ConversationRole
  content: string
  createdAt: Date
}

export interface AutomationRule {
  id: string
  fundId: string
  name: string
  conditionJson: Record<string, unknown>
  actionJson: Record<string, unknown>
  isActive: boolean
  lastTriggeredAt: Date | null
  createdAt: Date
}

export interface AutomationProposal {
  id: string
  fundId: string
  proposedActionJson: Record<string, unknown>
  reasoning: string
  status: AutomationProposalStatus
  createdAt: Date
}

// API request/response types
export interface CreateAccountRequest {
  name: string
}

export interface DepositWithdrawRequest {
  amount: number
  note?: string
}

export interface CreateFundRequest {
  accountId: string
  name: string
  description?: string
  riskProfile: RiskProfile
  automationMode: AutomationMode
  strategyTags?: string[]
}

export interface TransferToFundRequest {
  fundId: string
  amount: number
}

export interface UpdateFundRequest {
  name?: string
  description?: string
  riskProfile?: RiskProfile
  automationMode?: AutomationMode
  strategyTags?: string[]
  aiDrivenAcknowledgedAt?: string
}

export interface ApiError {
  error: string
  code?: string
}
