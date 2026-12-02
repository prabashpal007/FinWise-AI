import {
  ESSENTIAL_CATEGORIES,
  type DemoGroup,
  type DemoSavingsGoal,
  type DemoTransaction,
  type StudentProfile,
} from '../../types/domain'

export interface FinancialSnapshot {
  monthlyPocketMoneyMinor: number
  previousSavingsMinor: number
  currentMonthExpensesMinor: number
  availableFundsMinor: number // current balance = pocket money + previous savings - current month expenses
  allocatedSavingsMinor: number
  spendableBalanceMinor: number // availableFunds - allocatedSavings
  totalIncomeMinor: number
  totalExpenseMinor: number
  essentialMonthExpensesMinor: number
  discretionaryMonthExpensesMinor: number
  categoryTotalsMonth: Record<string, number>
  categoryTotals90d: Record<string, number>
}

export interface WellnessBreakdown {
  score: number // 0 - 100
  label: 'Strong' | 'Steady' | 'Needs Focus'
  factors: {
    name: string
    points: number
    maxPoints: number
    explanation: string
  }[]
}

export interface GoalComputed extends DemoSavingsGoal {
  remainingMinor: number
  progressPercent: number
  requiredMonthlyMinor: number
  requiredWeeklyMinor: number
  estimatedCompletionDate: string | null
  feasible: boolean
  advice: string
}

export interface BudgetRecommendation {
  category: string
  recommendedMinor: number
  currentLimitMinor: number
  spentMinor: number
  utilizationPercent: number
  overspent: boolean
  reason: string
}

export interface PurchaseAnalysis {
  productName: string
  priceMinor: number
  needType: 'need' | 'want' | 'uncertain'
  fitsBudget: boolean
  spendableBeforeMinor: number
  spendableAfterMinor: number
  availableBeforeMinor: number
  availableAfterMinor: number
  percentOfAvailable: number
  percentOfSpendable: number
  upcomingEssentialsMinor: number
  goalImpactMinor: number
  daysUntilAllowance: number
  recommendation: string
  alternatives: string[]
}

export function monthPrefix(dateStr: string): string {
  return dateStr.slice(0, 7)
}

export function daysBetween(startISO: string, endISO: string): number {
  const s = new Date(`${startISO}T00:00:00`)
  const e = new Date(`${endISO}T00:00:00`)
  return Math.round((e.getTime() - s.getTime()) / 86_400_000)
}

export function addDaysISO(baseISO: string, days: number): string {
  const d = new Date(`${baseISO}T00:00:00`)
  d.setDate(d.getDate() + days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function computeFinancialSnapshot(
  transactions: DemoTransaction[],
  goals: DemoSavingsGoal[],
  todayStr: string,
): FinancialSnapshot {
  const currentMonth = monthPrefix(todayStr)
  let priorIncome = 0
  let priorExpense = 0
  let currentMonthIncome = 0
  let currentMonthExpense = 0
  let essentialMonth = 0
  let discretionaryMonth = 0
  const categoryTotalsMonth: Record<string, number> = {}
  const categoryTotals90d: Record<string, number> = {}

  for (const tx of transactions) {
    if (tx.kind === 'income') {
      if (monthPrefix(tx.occurredOn) === currentMonth) {
        currentMonthIncome += tx.amountMinor
      } else if (tx.occurredOn < `${currentMonth}-01`) {
        priorIncome += tx.amountMinor
      }
    } else {
      categoryTotals90d[tx.category] = (categoryTotals90d[tx.category] ?? 0) + tx.amountMinor
      if (monthPrefix(tx.occurredOn) === currentMonth) {
        currentMonthExpense += tx.amountMinor
        categoryTotalsMonth[tx.category] = (categoryTotalsMonth[tx.category] ?? 0) + tx.amountMinor
        if (ESSENTIAL_CATEGORIES.has(tx.category.toLowerCase())) {
          essentialMonth += tx.amountMinor
        } else {
          discretionaryMonth += tx.amountMinor
        }
      } else if (tx.occurredOn < `${currentMonth}-01`) {
        priorExpense += tx.amountMinor
      }
    }
  }

  const previousSavingsMinor = priorIncome - priorExpense
  const availableFundsMinor = previousSavingsMinor + currentMonthIncome - currentMonthExpense
  const allocatedSavingsMinor = goals.reduce((acc, g) => acc + g.allocatedMinor, 0)
  const spendableBalanceMinor = availableFundsMinor - allocatedSavingsMinor

  return {
    monthlyPocketMoneyMinor: currentMonthIncome,
    previousSavingsMinor,
    currentMonthExpensesMinor: currentMonthExpense,
    availableFundsMinor,
    allocatedSavingsMinor,
    spendableBalanceMinor,
    totalIncomeMinor: priorIncome + currentMonthIncome,
    totalExpenseMinor: priorExpense + currentMonthExpense,
    essentialMonthExpensesMinor: essentialMonth,
    discretionaryMonthExpensesMinor: discretionaryMonth,
    categoryTotalsMonth,
    categoryTotals90d,
  }
}

export function computeWellnessScore(
  snapshot: FinancialSnapshot,
  budgets: Record<string, number>,
  goals: DemoSavingsGoal[],
  completedLessons: number,
): WellnessBreakdown {
  // Factor 1: Savings Reserve Ratio (0-30 pts)
  const baseFunds = Math.max(1, snapshot.monthlyPocketMoneyMinor + Math.max(0, snapshot.previousSavingsMinor))
  const reserveRatio = Math.max(0, snapshot.allocatedSavingsMinor / baseFunds)
  const savingsPoints = Math.min(30, Math.round(reserveRatio * 100))

  // Factor 2: Spendable Cushion (0-25 pts)
  const cushionRatio = snapshot.spendableBalanceMinor / Math.max(1, snapshot.monthlyPocketMoneyMinor)
  const cushionPoints =
    snapshot.spendableBalanceMinor <= 0 ? 0 : Math.min(25, Math.round(cushionRatio * 45))

  // Factor 3: Budget Adherence (0-25 pts)
  const budgetEntries = Object.entries(budgets).filter(([, limit]) => limit > 0)
  let budgetPoints = 20
  let adherenceNote = 'No custom caps exceeded.'
  if (budgetEntries.length > 0) {
    const within = budgetEntries.filter(
      ([cat, limit]) => (snapshot.categoryTotalsMonth[cat] ?? 0) <= limit,
    ).length
    budgetPoints = Math.round((within / budgetEntries.length) * 25)
    adherenceNote = `${within} of ${budgetEntries.length} category caps are on track.`
  }

  // Factor 4: Goal & Learning Engagement (0-20 pts)
  const goalActivePts = goals.length > 0 ? 8 : 0
  const lessonPts = Math.min(12, completedLessons * 2)
  const engagementPoints = goalActivePts + lessonPts

  const score = Math.max(0, Math.min(100, savingsPoints + cushionPoints + budgetPoints + engagementPoints))
  const label = score >= 75 ? 'Strong' : score >= 50 ? 'Steady' : 'Needs Focus'

  return {
    score,
    label,
    factors: [
      {
        name: 'Savings Reserve',
        points: savingsPoints,
        maxPoints: 30,
        explanation: `${Math.round(reserveRatio * 100)}% of monthly funds reserved in goals.`,
      },
      {
        name: 'Spendable Cushion',
        points: cushionPoints,
        maxPoints: 25,
        explanation: `Spendable balance covers ${Math.max(0, Math.round(cushionRatio * 100))}% of monthly allowance.`,
      },
      {
        name: 'Budget Discipline',
        points: budgetPoints,
        maxPoints: 25,
        explanation: adherenceNote,
      },
      {
        name: 'Goals & Learning',
        points: engagementPoints,
        maxPoints: 20,
        explanation: `${goals.length} active goal(s) and ${completedLessons} lesson(s) mastered.`,
      },
    ],
  }
}

export function computeGoalMetrics(
  goals: DemoSavingsGoal[],
  profile: StudentProfile,
  snapshot: FinancialSnapshot,
  todayStr: string,
): GoalComputed[] {
  const estimatedMonthlyCapacity = Math.max(
    10000, // floor ₹100/month capacity assumption if allowance is small
    Math.round(profile.monthlyAllowanceMinor * 0.35),
  )
  let remainingMonthlyPool = estimatedMonthlyCapacity

  const priorityRank: Record<string, number> = { high: 0, medium: 1, low: 2 }
  const ordered = [...goals].sort(
    (a, b) =>
      priorityRank[a.priority] - priorityRank[b.priority] ||
      a.targetDate.localeCompare(b.targetDate),
  )

  return ordered.map((g) => {
    const remaining = Math.max(0, g.targetMinor - g.allocatedMinor)
    const daysLeft = Math.max(1, daysBetween(todayStr, g.targetDate))
    const monthsLeft = Math.max(1, Math.ceil(daysLeft / 30))
    const requiredMonthly = remaining === 0 ? 0 : Math.ceil(remaining / monthsLeft)
    const requiredWeekly = remaining === 0 ? 0 : Math.ceil((remaining * 7) / daysLeft)
    const progressPercent =
      g.targetMinor > 0 ? Math.min(100, Math.floor((g.allocatedMinor * 100) / g.targetMinor)) : 0

    const allocatedMonthlyPace = Math.min(
      remainingMonthlyPool,
      Math.max(requiredMonthly, Math.round(estimatedMonthlyCapacity * 0.4)),
    )
    remainingMonthlyPool = Math.max(0, remainingMonthlyPool - allocatedMonthlyPace)

    let estimatedCompletionDate: string | null = todayStr
    if (remaining > 0) {
      if (allocatedMonthlyPace > 0) {
        const estDays = Math.ceil((remaining * 30) / allocatedMonthlyPace)
        estimatedCompletionDate = addDaysISO(todayStr, Math.min(estDays, 3650))
      } else {
        estimatedCompletionDate = null
      }
    }

    const feasible =
      remaining === 0 ||
      (estimatedCompletionDate !== null &&
        estimatedCompletionDate <= g.targetDate &&
        requiredMonthly <= Math.max(profile.monthlyAllowanceMinor, snapshot.availableFundsMinor))

    const advice =
      remaining === 0
        ? 'Goal fully funded! Ready whenever you decide.'
        : feasible
          ? `Set aside ₹${Math.ceil(requiredWeekly / 100)}/week to hit your target on time.`
          : 'Target date is tight at your current saving pace—extend the date or trim discretionary spends.'

    return {
      ...g,
      remainingMinor: remaining,
      progressPercent,
      requiredMonthlyMinor: requiredMonthly,
      requiredWeeklyMinor: requiredWeekly,
      estimatedCompletionDate,
      feasible,
      advice,
    }
  })
}

export function computeBudgetPlan(
  snapshot: FinancialSnapshot,
  budgets: Record<string, number>,
  goals: GoalComputed[],
  profile: StudentProfile,
  todayStr: string,
): {
  dailyLimitMinor: number
  weeklyLimitMinor: number
  monthlyLimitMinor: number
  daysToAllowance: number
  recommendations: BudgetRecommendation[]
  overspentCategories: string[]
} {
  const daysToAllowance = Math.max(1, daysBetween(todayStr, profile.nextAllowanceDate))
  const spendable = Math.max(0, snapshot.spendableBalanceMinor)
  const dailyLimitMinor = Math.floor(spendable / daysToAllowance)
  const weeklyLimitMinor = Math.min(spendable, dailyLimitMinor * 7)
  const monthlyGoalNeed = goals.reduce((acc, g) => acc + g.requiredMonthlyMinor, 0)
  const monthlyLimitMinor = Math.max(
    0,
    profile.monthlyAllowanceMinor - Math.min(profile.monthlyAllowanceMinor, monthlyGoalNeed),
  )

  const categories = Array.from(
    new Set([...Object.keys(budgets), ...Object.keys(snapshot.categoryTotalsMonth)]),
  )

  const overspentCategories: string[] = []
  const recommendations: BudgetRecommendation[] = categories.map((cat) => {
    const limit = budgets[cat] ?? 0
    const spent = snapshot.categoryTotalsMonth[cat] ?? 0
    const utilizationPercent = limit > 0 ? Math.round((spent * 100) / limit) : 0
    const overspent = limit > 0 && spent > limit
    if (overspent) overspentCategories.push(cat)

    const histAvg = Math.round((snapshot.categoryTotals90d[cat] ?? spent) / 3)
    const isEssential = ESSENTIAL_CATEGORIES.has(cat.toLowerCase())
    const recommendedMinor = isEssential
      ? Math.max(histAvg, spent)
      : Math.max(5000, Math.round(histAvg * 0.9))

    const reason = overspent
      ? `Exceeded by ₹${((spent - limit) / 100).toFixed(0)} this month.`
      : isEssential
        ? 'Essential student category based on your 90-day pattern.'
        : '10% trim from 3-month average to boost goal savings.'

    return {
      category: cat,
      currentLimitMinor: limit,
      spentMinor: spent,
      utilizationPercent,
      overspent,
      recommendedMinor,
      reason,
    }
  })

  return {
    dailyLimitMinor,
    weeklyLimitMinor,
    monthlyLimitMinor,
    daysToAllowance,
    recommendations,
    overspentCategories,
  }
}

export function analyzePurchase(
  productName: string,
  priceMinor: number,
  needType: 'need' | 'want' | 'uncertain',
  snapshot: FinancialSnapshot,
  goals: GoalComputed[],
  profile: StudentProfile,
  todayStr: string,
): PurchaseAnalysis {
  const daysUntilAllowance = Math.max(1, daysBetween(todayStr, profile.nextAllowanceDate))
  const essential90d = Object.entries(snapshot.categoryTotals90d).reduce(
    (acc, [cat, val]) => (ESSENTIAL_CATEGORIES.has(cat.toLowerCase()) ? acc + val : acc),
    0,
  )
  const dailyEssentialRate =
    essential90d > 0
      ? essential90d / 90
      : snapshot.essentialMonthExpensesMinor / Math.max(1, new Date(`${todayStr}T00:00:00`).getDate())
  const upcomingEssentialsMinor = Math.round(
    dailyEssentialRate * Math.min(14, daysUntilAllowance),
  )

  const spendableBefore = snapshot.spendableBalanceMinor
  const spendableAfter = spendableBefore - priceMinor
  const availableBefore = snapshot.availableFundsMinor
  const availableAfter = availableBefore - priceMinor

  const fitsBudget = spendableAfter >= upcomingEssentialsMinor
  const percentOfAvailable =
    availableBefore > 0 ? Math.round((priceMinor * 100) / availableBefore) : 100
  const percentOfSpendable =
    spendableBefore > 0 ? Math.round((priceMinor * 100) / spendableBefore) : 100
  const goalImpactMinor = spendableAfter < 0 ? Math.min(snapshot.allocatedSavingsMinor, -spendableAfter) : 0

  let recommendation = ''
  if (fitsBudget) {
    recommendation =
      needType === 'want'
        ? `${productName} fits your spendable balance, leaving ₹${(spendableAfter / 100).toFixed(2)} before upcoming essentials. Consider waiting 24 hours to be sure it's a priority.`
        : `${productName} fits safely within your spendable balance without touching reserved goal savings.`
  } else if (spendableAfter >= 0) {
    recommendation = `Buying ${productName} leaves ₹${(spendableAfter / 100).toFixed(2)}, which is tight for your estimated ₹${(upcomingEssentialsMinor / 100).toFixed(2)} upcoming essentials.`
  } else {
    recommendation = `${productName} exceeds your spendable balance by ₹${((-spendableAfter) / 100).toFixed(2)} and would eat into your reserved goal savings.`
  }

  const topGoal = goals.find((g) => g.remainingMinor > 0)
  const alternatives: string[] = [
    `Wait ${daysUntilAllowance} day(s) until your next allowance on ${profile.nextAllowanceDate}.`,
    `Set aside ₹${Math.ceil(priceMinor / 400)} per week for 4 weeks instead of buying all at once.`,
  ]
  if (topGoal) {
    alternatives.push(
      `Compare this against your "${topGoal.name}" goal (₹${(topGoal.remainingMinor / 100).toFixed(0)} remaining).`,
    )
  }

  return {
    productName,
    priceMinor,
    needType,
    fitsBudget,
    spendableBeforeMinor: spendableBefore,
    spendableAfterMinor: spendableAfter,
    availableBeforeMinor: availableBefore,
    availableAfterMinor: availableAfter,
    percentOfAvailable,
    percentOfSpendable,
    upcomingEssentialsMinor,
    goalImpactMinor,
    daysUntilAllowance,
    recommendation,
    alternatives,
  }
}

/**
 * Exact integer-paise largest-remainder split and simplified debt settlement.
 */
export function splitEqualPaise(totalMinor: number, memberIds: string[]): Record<string, number> {
  if (memberIds.length === 0 || totalMinor <= 0) return {}
  const base = Math.floor(totalMinor / memberIds.length)
  let rem = totalMinor - base * memberIds.length
  const result: Record<string, number> = {}
  for (const id of [...memberIds].sort()) {
    result[id] = base + (rem > 0 ? 1 : 0)
    if (rem > 0) rem -= 1
  }
  return result
}

export function computeGroupBalancesAndSettlements(group: DemoGroup): {
  balances: Record<string, number>
  settlements: { senderId: string; recipientId: string; amountMinor: number }[]
} {
  const balances: Record<string, number> = {}
  for (const m of group.members) {
    balances[m.id] = 0
  }
  for (const exp of group.expenses) {
    balances[exp.payerId] = (balances[exp.payerId] ?? 0) + exp.amountMinor
    for (const [mid, share] of Object.entries(exp.splits)) {
      balances[mid] = (balances[mid] ?? 0) - share
    }
  }

  const debtors = Object.entries(balances)
    .filter(([, v]) => v < 0)
    .map(([id, v]) => ({ id, amount: -v }))
    .sort((a, b) => a.id.localeCompare(b.id))
  const creditors = Object.entries(balances)
    .filter(([, v]) => v > 0)
    .map(([id, v]) => ({ id, amount: v }))
    .sort((a, b) => a.id.localeCompare(b.id))

  const settlements: { senderId: string; recipientId: string; amountMinor: number }[] = []
  let i = 0
  let j = 0
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount)
    if (pay > 0) {
      settlements.push({
        senderId: debtors[i].id,
        recipientId: creditors[j].id,
        amountMinor: pay,
      })
    }
    debtors[i].amount -= pay
    creditors[j].amount -= pay
    if (debtors[i].amount === 0) i += 1
    if (creditors[j].amount === 0) j += 1
  }

  return { balances, settlements }
}
