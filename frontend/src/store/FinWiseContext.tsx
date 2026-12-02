import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { DEMO_MODE, DEMO_STORAGE_KEY } from '../config/mode'
import {
  computeBudgetPlan,
  computeFinancialSnapshot,
  computeGoalMetrics,
  computeWellnessScore,
  splitEqualPaise,
  type FinancialSnapshot,
  type GoalComputed,
  type WellnessBreakdown,
} from '../lib/finance/math'
import { computeStatisticalInsights } from '../lib/simulation/engines'
import { BADGE_DEFINITIONS, buildWeeklyChallenges, DEMO_LESSONS } from '../mocks/educationData'
import { createInitialDemoState } from '../mocks/seedData'
import { generateSimulatedMentorReply } from '../services/demo/mentorSimulator'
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
import { todayISO } from '../utils/money'

function loadPersistedDemoState(): DemoState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DemoState>
      if (parsed && parsed.profile && Array.isArray(parsed.transactions)) {
        const fallback = createInitialDemoState()
        return {
          ...fallback,
          ...parsed,
          profile: { ...fallback.profile, ...parsed.profile },
          budgets: parsed.budgets ?? fallback.budgets,
          goals: parsed.goals ?? fallback.goals,
          groups: parsed.groups ?? fallback.groups,
          completedLessonIds: parsed.completedLessonIds ?? fallback.completedLessonIds,
          mentorHistory: parsed.mentorHistory ?? fallback.mentorHistory,
        }
      }
    }
  } catch {
    // Corrupted localStorage falls back safely to deterministic seed
  }
  return createInitialDemoState()
}

interface FinWiseContextValue {
  demoMode: boolean
  today: string
  state: DemoState
  snapshot: FinancialSnapshot
  goalsComputed: GoalComputed[]
  wellness: WellnessBreakdown
  budgetPlan: ReturnType<typeof computeBudgetPlan>
  insights: ReturnType<typeof computeStatisticalInsights>
  xp: number
  level: number
  earnedBadges: typeof BADGE_DEFINITIONS
  weeklyChallenges: ReturnType<typeof buildWeeklyChallenges>
  // Mutations
  addTransaction: (tx: Omit<DemoTransaction, 'id'>) => { ok: boolean; error?: string }
  updateTransaction: (id: string, tx: Omit<DemoTransaction, 'id'>) => { ok: boolean; error?: string }
  deleteTransaction: (id: string) => void
  recordPocketMoney: (amountMinor: number, note?: string, dateStr?: string) => void
  updateBudgetLimit: (category: string, limitMinor: number) => void
  updateAllBudgets: (limits: Record<string, number>) => void
  createGoal: (goal: Omit<DemoSavingsGoal, 'id' | 'allocatedMinor'>) => void
  editGoal: (id: string, patch: Partial<Omit<DemoSavingsGoal, 'id'>>) => void
  deleteGoal: (id: string) => void
  allocateGoal: (id: string, amountMinor: number) => { ok: boolean; error?: string }
  submitQuizAnswer: (lessonId: string, choiceIndex: number) => {
    correct: boolean
    feedback: string
    xpAwarded: number
  }
  createGroup: (name: string, memberNames: string[]) => { ok: boolean; error?: string }
  addGroupMember: (groupId: string, name: string) => { ok: boolean; error?: string }
  addGroupExpense: (
    groupId: string,
    payload: {
      description: string
      amountMinor: number
      payerId: string
      method: 'equal' | 'unequal'
      customSplits?: Record<string, number>
    },
  ) => { ok: boolean; error?: string }
  sendMentorMessage: (text: string, lang: MentorLanguage) => Promise<MentorChatMessage>
  clearMentorChat: () => void
  updateProfile: (patch: Partial<StudentProfile>) => void
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  resetDemoData: () => void
}

const FinWiseContext = createContext<FinWiseContextValue | null>(null)

export function FinWiseProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(() => loadPersistedDemoState())
  const today = todayISO()

  // Persist to localStorage automatically
  useEffect(() => {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore quota errors
    }
  }, [state])

  // Sync dark/light class on <html>
  useEffect(() => {
    const root = document.documentElement
    if (state.theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    localStorage.setItem('finwise:theme', state.theme)
  }, [state.theme])

  const snapshot = useMemo(
    () => computeFinancialSnapshot(state.transactions, state.goals, today),
    [state.transactions, state.goals, today],
  )

  const goalsComputed = useMemo(
    () => computeGoalMetrics(state.goals, state.profile, snapshot, today),
    [state.goals, state.profile, snapshot, today],
  )

  const wellness = useMemo(
    () =>
      computeWellnessScore(
        snapshot,
        state.budgets,
        state.goals,
        state.completedLessonIds.length,
      ),
    [snapshot, state.budgets, state.goals, state.completedLessonIds.length],
  )

  const budgetPlan = useMemo(
    () => computeBudgetPlan(snapshot, state.budgets, goalsComputed, state.profile, today),
    [snapshot, state.budgets, goalsComputed, state.profile, today],
  )

  const insights = useMemo(
    () => computeStatisticalInsights(state.transactions, snapshot),
    [state.transactions, snapshot],
  )

  const xp = useMemo(() => {
    const lessonXp = state.completedLessonIds.reduce((acc, id) => {
      const found = DEMO_LESSONS.find((l) => l.id === id)
      return acc + (found?.xpReward ?? 25)
    }, 0)
    return lessonXp + state.quizAttemptsCount * 5 + state.xpBonus
  }, [state.completedLessonIds, state.quizAttemptsCount, state.xpBonus])

  const level = 1 + Math.floor(xp / 100)

  const earnedBadges = useMemo(() => {
    const ctx = {
      completedLessons: state.completedLessonIds.length,
      txCount: state.transactions.length,
      goalsCount: state.goals.filter((g) => g.allocatedMinor > 0).length,
      groupsCount: state.groups.length,
    }
    return BADGE_DEFINITIONS.filter((b) => b.rule(ctx))
  }, [
    state.completedLessonIds.length,
    state.transactions.length,
    state.goals,
    state.groups.length,
  ])

  const weeklyChallenges = useMemo(() => {
    const monthPrefix = today.slice(0, 7)
    const recentTxCount = state.transactions.filter(
      (t) => t.kind === 'expense' && t.occurredOn.startsWith(monthPrefix),
    ).length
    const goalsAllocatedCount = state.goals.filter((g) => g.allocatedMinor > 0).length
    return buildWeeklyChallenges({
      completedLessons: state.completedLessonIds.length,
      recentTxCount,
      goalsAllocatedCount,
    })
  }, [state.completedLessonIds.length, state.transactions, state.goals, today])

  const addTransaction = useCallback(
    (tx: Omit<DemoTransaction, 'id'>) => {
      if (tx.amountMinor <= 0) {
        return { ok: false, error: 'Amount must be greater than ₹0.00.' }
      }
      if (tx.kind === 'expense' && snapshot.spendableBalanceMinor - tx.amountMinor < 0) {
        return {
          ok: false,
          error:
            'This expense exceeds your spendable balance. Release savings from a goal or record pocket money first.',
        }
      }
      const created: DemoTransaction = {
        ...tx,
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      }
      setState((prev) => ({
        ...prev,
        transactions: [created, ...prev.transactions].sort((a, b) =>
          b.occurredOn.localeCompare(a.occurredOn),
        ),
      }))
      return { ok: true }
    },
    [snapshot.spendableBalanceMinor],
  )

  const updateTransaction = useCallback(
    (id: string, tx: Omit<DemoTransaction, 'id'>) => {
      if (tx.amountMinor <= 0) {
        return { ok: false, error: 'Amount must be greater than ₹0.00.' }
      }
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions
          .map((item) => (item.id === id ? { ...tx, id } : item))
          .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn)),
      }))
      return { ok: true }
    },
    [],
  )

  const deleteTransaction = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((item) => item.id !== id),
    }))
  }, [])

  const recordPocketMoney = useCallback(
    (amountMinor: number, note = 'Pocket money recorded', dateStr = today) => {
      if (amountMinor <= 0) return
      const created: DemoTransaction = {
        id: `tx-inc-${Date.now()}`,
        kind: 'income',
        amountMinor,
        category: 'Pocket Money',
        description: note,
        occurredOn: dateStr,
        recurring: 'none',
      }
      setState((prev) => ({
        ...prev,
        transactions: [created, ...prev.transactions].sort((a, b) =>
          b.occurredOn.localeCompare(a.occurredOn),
        ),
      }))
    },
    [today],
  )

  const updateBudgetLimit = useCallback((category: string, limitMinor: number) => {
    setState((prev) => ({
      ...prev,
      budgets: { ...prev.budgets, [category]: Math.max(0, limitMinor) },
    }))
  }, [])

  const updateAllBudgets = useCallback((limits: Record<string, number>) => {
    setState((prev) => ({
      ...prev,
      budgets: { ...limits },
    }))
  }, [])

  const createGoal = useCallback((goal: Omit<DemoSavingsGoal, 'id' | 'allocatedMinor'>) => {
    setState((prev) => ({
      ...prev,
      goals: [
        ...prev.goals,
        {
          ...goal,
          id: `goal-${Date.now()}`,
          allocatedMinor: 0,
        },
      ],
    }))
  }, [])

  const editGoal = useCallback((id: string, patch: Partial<Omit<DemoSavingsGoal, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    }))
  }, [])

  const deleteGoal = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }))
  }, [])

  const allocateGoal = useCallback(
    (id: string, amountMinor: number) => {
      const target = state.goals.find((g) => g.id === id)
      if (!target) return { ok: false, error: 'Goal not found.' }
      if (amountMinor <= 0) return { ok: false, error: 'Enter a positive amount.' }
      const remainingToTarget = Math.max(0, target.targetMinor - target.allocatedMinor)
      if (amountMinor > remainingToTarget) {
        return { ok: false, error: 'Allocation exceeds the remaining goal target.' }
      }
      if (amountMinor > snapshot.spendableBalanceMinor) {
        return {
          ok: false,
          error: 'Allocation exceeds your spendable balance (prevents double-counting).',
        }
      }
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === id ? { ...g, allocatedMinor: g.allocatedMinor + amountMinor } : g,
        ),
      }))
      return { ok: true }
    },
    [state.goals, snapshot.spendableBalanceMinor],
  )

  const submitQuizAnswer = useCallback(
    (lessonId: string, choiceIndex: number) => {
      const lesson = DEMO_LESSONS.find((l) => l.id === lessonId)
      if (!lesson) {
        return { correct: false, feedback: 'Lesson not found.', xpAwarded: 0 }
      }
      const correct = choiceIndex === lesson.correctIndex
      const alreadyDone = state.completedLessonIds.includes(lessonId)
      const xpAwarded = (correct && !alreadyDone ? lesson.xpReward : 0) + 5

      setState((prev) => ({
        ...prev,
        quizAttemptsCount: prev.quizAttemptsCount + 1,
        completedLessonIds:
          correct && !prev.completedLessonIds.includes(lessonId)
            ? [...prev.completedLessonIds, lessonId]
            : prev.completedLessonIds,
      }))
      return { correct, feedback: lesson.feedback, xpAwarded }
    },
    [state.completedLessonIds],
  )

  const createGroup = useCallback((name: string, memberNames: string[]) => {
    const cleanName = name.trim()
    const distinct = Array.from(new Set(memberNames.map((n) => n.trim()).filter(Boolean)))
    if (!cleanName || distinct.length < 2) {
      return { ok: false, error: 'Provide a group name and at least 2 distinct friend names.' }
    }
    const newGroup: DemoGroup = {
      id: `grp-${Date.now()}`,
      name: cleanName,
      members: distinct.map((m, idx) => ({ id: `mem-${Date.now()}-${idx}`, name: m })),
      expenses: [],
    }
    setState((prev) => ({
      ...prev,
      groups: [...prev.groups, newGroup],
    }))
    return { ok: true }
  }, [])

  const addGroupMember = useCallback((groupId: string, name: string) => {
    const clean = name.trim()
    if (!clean) return { ok: false, error: 'Enter a friend name.' }
    let errorMsg: string | undefined
    setState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => {
        if (g.id !== groupId) return g
        if (g.members.some((m) => m.name.toLowerCase() === clean.toLowerCase())) {
          errorMsg = 'Member already exists in this group.'
          return g
        }
        return {
          ...g,
          members: [...g.members, { id: `mem-${Date.now()}`, name: clean }],
        }
      }),
    }))
    return errorMsg ? { ok: false, error: errorMsg } : { ok: true }
  }, [])

  const addGroupExpense = useCallback(
    (
      groupId: string,
      payload: {
        description: string
        amountMinor: number
        payerId: string
        method: 'equal' | 'unequal'
        customSplits?: Record<string, number>
      },
    ) => {
      const group = state.groups.find((g) => g.id === groupId)
      if (!group) return { ok: false, error: 'Group not found.' }
      if (payload.amountMinor <= 0) return { ok: false, error: 'Amount must be positive.' }
      let splits: Record<string, number>
      if (payload.method === 'equal') {
        splits = splitEqualPaise(
          payload.amountMinor,
          group.members.map((m) => m.id),
        )
      } else {
        splits = payload.customSplits ?? {}
        const sum = Object.values(splits).reduce((a, b) => a + b, 0)
        if (sum !== payload.amountMinor) {
          return {
            ok: false,
            error: `Unequal splits must sum to ₹${(payload.amountMinor / 100).toFixed(2)}.`,
          }
        }
      }
      setState((prev) => ({
        ...prev,
        groups: prev.groups.map((g) =>
          g.id === groupId
            ? {
                ...g,
                expenses: [
                  {
                    id: `gexp-${Date.now()}`,
                    description: payload.description.trim(),
                    amountMinor: payload.amountMinor,
                    payerId: payload.payerId,
                    method: payload.method,
                    splits,
                    createdAt: today,
                  },
                  ...g.expenses,
                ],
              }
            : g,
        ),
      }))
      return { ok: true }
    },
    [state.groups, today],
  )

  const sendMentorMessage = useCallback(
    async (text: string, lang: MentorLanguage) => {
      const userMsg: MentorChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        language: lang,
        timestamp: new Date().toISOString(),
        text: text.trim(),
      }
      setState((prev) => ({
        ...prev,
        mentorHistory: [...prev.mentorHistory, userMsg],
      }))

      // Brief simulated typing latency for natural UX
      await new Promise((r) => setTimeout(r, 380))

      const reply = generateSimulatedMentorReply(
        text,
        lang,
        state,
        snapshot,
        goalsComputed,
      )
      setState((prev) => ({
        ...prev,
        mentorHistory: [...prev.mentorHistory, reply],
      }))
      return reply
    },
    [state, snapshot, goalsComputed],
  )

  const clearMentorChat = useCallback(() => {
    const fresh = createInitialDemoState(today).mentorHistory
    setState((prev) => ({
      ...prev,
      mentorHistory: fresh,
    }))
  }, [today])

  const updateProfile = useCallback((patch: Partial<StudentProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }))
  }, [])

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((prev) => ({ ...prev, theme }))
  }, [])

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }))
  }, [])

  const resetDemoData = useCallback(() => {
    const fresh = createInitialDemoState(todayISO())
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh))
    setState(fresh)
  }, [])

  return (
    <FinWiseContext.Provider
      value={{
        demoMode: DEMO_MODE,
        today,
        state,
        snapshot,
        goalsComputed,
        wellness,
        budgetPlan,
        insights,
        xp,
        level,
        earnedBadges,
        weeklyChallenges,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        recordPocketMoney,
        updateBudgetLimit,
        updateAllBudgets,
        createGoal,
        editGoal,
        deleteGoal,
        allocateGoal,
        submitQuizAnswer,
        createGroup,
        addGroupMember,
        addGroupExpense,
        sendMentorMessage,
        clearMentorChat,
        updateProfile,
        setTheme,
        toggleTheme,
        resetDemoData,
      }}
    >
      {children}
    </FinWiseContext.Provider>
  )
}

export function useFinWise() {
  const ctx = useContext(FinWiseContext)
  if (!ctx) throw new Error('useFinWise must be used inside FinWiseProvider')
  return ctx
}
