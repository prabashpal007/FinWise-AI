import type {
  DemoGroup,
  DemoSavingsGoal,
  DemoState,
  DemoTransaction,
  MentorChatMessage,
  MentorLanguage,
  StudentProfile,
  ThemeMode,
} from '../types/domain'

export interface AuthServiceInterface {
  mode: 'demo' | 'api'
  getProfile: () => StudentProfile
}

export interface TransactionServiceInterface {
  list: () => DemoTransaction[]
  add: (tx: Omit<DemoTransaction, 'id'>) => void
  update: (id: string, tx: Omit<DemoTransaction, 'id'>) => void
  remove: (id: string) => void
}

export interface BudgetServiceInterface {
  getLimits: () => Record<string, number>
  updateLimits: (limits: Record<string, number>) => void
}

export interface SavingsServiceInterface {
  listGoals: () => DemoSavingsGoal[]
  createGoal: (goal: Omit<DemoSavingsGoal, 'id' | 'allocatedMinor'>) => void
  editGoal: (id: string, patch: Partial<Omit<DemoSavingsGoal, 'id'>>) => void
  deleteGoal: (id: string) => void
  allocateToGoal: (id: string, deltaMinor: number) => void
}

export interface MentorServiceInterface {
  ask: (question: string, lang: MentorLanguage) => Promise<MentorChatMessage>
  clearHistory: () => void
}

export interface LearningServiceInterface {
  completeLesson: (lessonId: string, correct: boolean) => void
}

export interface GroupServiceInterface {
  list: () => DemoGroup[]
  createGroup: (name: string, memberNames: string[]) => void
  addMember: (groupId: string, name: string) => void
  addExpense: (
    groupId: string,
    payload: {
      description: string
      amountMinor: number
      payerId: string
      method: 'equal' | 'unequal'
      splits: Record<string, number>
    },
  ) => void
}

export interface DemoStoreActions {
  state: DemoState
  resetDemoData: () => void
  setTheme: (theme: ThemeMode) => void
}
