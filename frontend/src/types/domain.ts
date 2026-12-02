export type ThemeMode = 'dark' | 'light'
export type MentorLanguage = 'en' | 'hi' | 'hinglish'
export type TransactionKind = 'income' | 'expense'
export type RecurringCycle = 'none' | 'weekly' | 'monthly'
export type GoalPriority = 'high' | 'medium' | 'low'

export const DEMO_EXPENSE_CATEGORIES = [
  'School canteen',
  'Stationery',
  'Transportation',
  'Entertainment',
  'Shopping',
  'Games',
  'Books',
  'Gifts',
  'Miscellaneous',
] as const

export const ESSENTIAL_CATEGORIES = new Set([
  'school canteen',
  'stationery',
  'transportation',
  'books',
  'food',
  'transport',
  'education',
])

export interface StudentProfile {
  id: string
  name: string
  age: number
  role: 'student' | 'guardian'
  language: 'English' | 'Hindi' | 'Hinglish'
  knowledgeLevel: 'beginner' | 'intermediate' | 'advanced'
  monthlyAllowanceMinor: number
  nextAllowanceDate: string
  allowanceFrequency: 'weekly' | 'monthly'
}

export interface DemoTransaction {
  id: string
  kind: TransactionKind
  amountMinor: number
  category: string
  description: string
  occurredOn: string // YYYY-MM-DD
  recurring: RecurringCycle
}

export interface DemoSavingsGoal {
  id: string
  name: string
  targetMinor: number
  allocatedMinor: number
  targetDate: string
  priority: GoalPriority
  icon: string
}

export interface DemoLesson {
  id: string
  topic: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  title: string
  summary: string
  explanation: string
  workedExample: string
  tryItPrompt: string
  question: string
  options: string[]
  correctIndex: number
  feedback: string
  xpReward: number
}

export interface DemoChallenge {
  id: string
  title: string
  description: string
  targetCount: number
  currentCount: number
  xpReward: number
  completed: boolean
}

export interface DemoGroupMember {
  id: string
  name: string
}

export interface DemoGroupExpense {
  id: string
  description: string
  amountMinor: number
  payerId: string
  method: 'equal' | 'unequal'
  splits: Record<string, number> // memberId -> paise
  createdAt: string
}

export interface DemoGroup {
  id: string
  name: string
  members: DemoGroupMember[]
  expenses: DemoGroupExpense[]
}

export interface MentorInsightCard {
  label: string
  value: string
  tone: 'emerald' | 'purple' | 'amber' | 'navy'
}

export interface MentorChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  language: MentorLanguage
  timestamp: string
  insightCards?: MentorInsightCard[]
  followUps?: string[]
  sourceLabel?: string
}

export interface DemoState {
  profile: StudentProfile
  transactions: DemoTransaction[]
  budgets: Record<string, number> // category -> monthly limit in paise
  goals: DemoSavingsGoal[]
  completedLessonIds: string[]
  quizAttemptsCount: number
  xpBonus: number
  groups: DemoGroup[]
  mentorHistory: MentorChatMessage[]
  theme: ThemeMode
}
