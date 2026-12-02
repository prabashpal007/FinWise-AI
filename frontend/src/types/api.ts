export type Role = 'student' | 'guardian'
export type AgeRange = '10-12' | '13-15' | '16-18' | 'adult' | 'unspecified'
export type ProfileLanguage = 'English' | 'Hindi' | 'Hinglish'
export type KnowledgeLevel = 'beginner' | 'intermediate' | 'advanced'
export type TransactionKind = 'income' | 'expense'
export type RecurringCycle = 'none' | 'weekly' | 'monthly'
export type Priority = 'low' | 'medium' | 'high'

export interface DemoAuthResponse {
  access_token: string
  token_type: string
  mode: 'demo'
  expires_in: number
}

export interface UserProfile {
  id: string
  role: Role
  language: ProfileLanguage
  age_range: AgeRange
  knowledge_level: KnowledgeLevel
  consent: boolean
  external_ai: boolean
  onboarded?: boolean
  expense_categories: string[]
  savings_interest: string
}

export interface ProfileUpdatePayload {
  role: Role
  age_range: AgeRange
  language: ProfileLanguage
  knowledge_level: KnowledgeLevel
  consent: boolean
  external_ai: boolean
  expense_categories: string[]
  savings_interest: string
}

export interface TransactionRecord {
  id: string
  kind: TransactionKind
  amount_minor: number
  category: string
  description: string
  occurred_on: string
  recurring: RecurringCycle
}

export interface TransactionPayload {
  kind: TransactionKind
  amount_minor: number
  category: string
  description: string
  occurred_on: string
  recurring: RecurringCycle
}

export interface TransactionsPage {
  items: TransactionRecord[]
  total: number
}

export interface SavingsGoal {
  id: string
  name: string
  target_minor: number
  target_date: string
  priority: Priority
  icon: string
  allocated_minor: number
  weekly_minor: number
  monthly_minor: number
  progress_percent: number
  estimated_completion: string | null
  feasible: boolean
  alternative: string | null
}

export interface DashboardSummary {
  income_minor: number
  expense_minor: number
  allocated_minor: number
  balance_minor: number
  available_minor: number
  week_minor: number
  month_minor: number
  categories: { category: string; amount_minor: number }[]
  daily: { date: string; income_minor: number; expense_minor: number }[]
  goals: SavingsGoal[]
  upcoming_allowance: string | null
  budget_utilization: {
    category: string
    limit_minor: number
    spent_minor: number
    percent: number | null
  }[]
  learning_progress: number
  insight: string
}

export interface AllowanceSchedule {
  amount_minor: number
  frequency: 'weekly' | 'monthly'
  next_date: string
}

export interface BudgetPlan {
  daily_minor: number
  weekly_minor: number
  monthly_minor: number
  savings_minor: number
  essential_minor: number
  limits: Record<string, number>
  warnings: string[]
  days: number
}

export interface PurchaseAdvice {
  name: string
  affordable: boolean
  remaining_minor: number
  goal_impact_minor: number
  essential_minor: number
  advice: string
  days_to_allowance: number
}

export interface MentorResponse {
  answer: string
  sources: { title: string; url: string }[]
  mode: 'local' | 'provider-assisted'
}

export interface ExtractedTransactionPreview {
  amount_minor: number
  category: string
  description: string
  date: string
}

export interface VoiceExtractResponse {
  requires_confirmation: boolean
  transactions: ExtractedTransactionPreview[]
  text?: string
}

export interface PredictionsResponse {
  forecast: {
    method: string
    next_day_minor: number | null
    observed_days: number
    historical_error_band_minor?: [number, number]
    test_days?: number
    metrics: Record<string, { mae_minor: number; rmse_minor: number }>
  }
  alerts: {
    transaction_id: string
    amount_minor: number
    category: string
    method: string
    message: string
  }[]
}

export interface ClassificationResult {
  category: string
  confidence: number | null
  method: string
}

export interface DigitalTwinScenario {
  days: 7 | 30 | 90 | 180
  daily_spending_minor: number
  essential_daily_minor: number
  daily_savings_minor: number
  allowance_minor: number
  allowance_every_days: number
  planned_purchase_minor: number
  purchase_day: number
}

export interface DigitalTwinResult {
  points: {
    day: number
    baseline_minor: number
    balance_minor: number
    savings_minor: number
  }[]
  shortfall_minor: number
  goal_timelines: {
    id: string
    name: string
    remaining_minor: number
    completion_day: number | null
  }[]
  projected_balance_minor: number
  estimated_savings_minor: number
  assumptions: string[]
}

export interface LessonItem {
  id: string
  title: string
  path: 'Beginner' | 'Intermediate' | 'Advanced' | string
  explanation: string
  example: string
  activity: string
  question: string
  options: string[]
  completed: boolean
}

export interface LearningOverview {
  lessons: LessonItem[]
  recommendations: { id: string; title: string; reason: string }[]
  xp: number
  level: number
  badges: string[]
  challenge: { title: string; progress: number; target: number }
  certificate: string | null
}

export interface QuizGradeResult {
  correct: boolean
  feedback: string
  xp: number
}

export interface LabSimulationResult {
  ending_minor: number
  explanation: string
  simulation: boolean
}

export interface GroupSummary {
  id: string
  name: string
}

export interface GroupDetail {
  id: string
  name: string
  members: { id: string; name: string }[]
  expenses: {
    id: string
    description: string
    amount_minor: number
    payer_id: string
    method: 'equal' | 'percentage' | 'custom'
    created_at: string
  }[]
  balances: Record<string, number>
  settlements: {
    sender_id: string
    recipient_id: string
    amount_minor: number
  }[]
}

export interface GuardianLinkItem {
  id: string
  linked: boolean
  summary: boolean
  challenges: boolean
  allowance: boolean
  code?: string
}

export interface StudentChallenge {
  id: string
  title: string
}
