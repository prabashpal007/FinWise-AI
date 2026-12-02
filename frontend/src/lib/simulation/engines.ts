import type { DemoTransaction } from '../../types/domain'
import type { FinancialSnapshot } from '../finance/math'

export type TwinPresetId =
  | 'current'
  | 'reduced_spending'
  | 'increased_savings'
  | 'large_purchase'
  | 'custom'

export interface TwinSimulationInput {
  horizonDays: 7 | 30 | 90 | 180
  monthlyAllowanceMinor: number
  dailyExpenditureMinor: number
  monthlyEssentialMinor: number
  monthlySavingsMinor: number
  plannedPurchaseMinor: number
  plannedPurchaseDay: number
}

export interface TwinSimulationPoint {
  day: number
  label: string
  baselineBalanceMinor: number
  projectedBalanceMinor: number
  projectedSavingsMinor: number
}

export interface TwinSimulationOutput {
  points: TwinSimulationPoint[]
  endingBalanceMinor: number
  totalNewSavingsMinor: number
  peakShortfallMinor: number
  firstShortfallDay: number | null
  assumptions: string[]
}

export function runDigitalTwinSimulation(
  startingSpendableMinor: number,
  input: TwinSimulationInput,
): TwinSimulationOutput {
  const dailyEssential = Math.round(input.monthlyEssentialMinor / 30)
  const dailySavingsTarget = Math.round(input.monthlySavingsMinor / 30)
  const dailyBaselineOutflow = input.dailyExpenditureMinor + dailyEssential

  let baseline = startingSpendableMinor
  let projected = startingSpendableMinor
  let cumulativeSavings = 0
  let peakShortfallMinor = 0
  let firstShortfallDay: number | null = null

  const points: TwinSimulationPoint[] = [
    {
      day: 0,
      label: 'Today',
      baselineBalanceMinor: baseline,
      projectedBalanceMinor: projected,
      projectedSavingsMinor: 0,
    },
  ]

  for (let day = 1; day <= input.horizonDays; day += 1) {
    // Monthly allowance arrives every 30 days
    if (day % 30 === 0) {
      baseline += input.monthlyAllowanceMinor
      projected += input.monthlyAllowanceMinor
    }

    baseline -= dailyBaselineOutflow
    projected -= input.dailyExpenditureMinor + dailyEssential

    if (input.plannedPurchaseMinor > 0 && day === input.plannedPurchaseDay) {
      projected -= input.plannedPurchaseMinor
    }

    const saveToday = Math.min(Math.max(0, projected), dailySavingsTarget)
    projected -= saveToday
    cumulativeSavings += saveToday

    if (projected < 0) {
      peakShortfallMinor = Math.max(peakShortfallMinor, -projected)
      if (firstShortfallDay === null) firstShortfallDay = day
    }

    points.push({
      day,
      label: `D${day}`,
      baselineBalanceMinor: baseline,
      projectedBalanceMinor: projected,
      projectedSavingsMinor: cumulativeSavings,
    })
  }

  return {
    points,
    endingBalanceMinor: projected,
    totalNewSavingsMinor: cumulativeSavings,
    peakShortfallMinor,
    firstShortfallDay,
    assumptions: [
      'Simulation starts from your current spendable balance after existing goal reserves.',
      'Monthly allowance and essentials are modeled over 30-day intervals.',
      'Daily savings contributions pause automatically if projected spendable balance reaches ₹0.',
      'This is a mathematical simulation, not a guarantee of future income or expenses.',
    ],
  }
}

export type LabCalculatorMode =
  | 'simple_interest'
  | 'compound_interest'
  | 'inflation'
  | 'monthly_savings'
  | 'emergency_fund'
  | 'fictional_investment'

export interface LabCalculatorResult {
  endingMinor: number
  totalContributedMinor: number
  netChangeMinor: number
  yearlySeries: { year: string; principal: number; value: number }[]
  explanation: string
}

export function runMoneyLabCalculator(params: {
  mode: LabCalculatorMode
  principalMinor: number
  monthlyMinor: number
  annualRatePercent: number
  years: number
}): LabCalculatorResult {
  const { mode, principalMinor, monthlyMinor, annualRatePercent, years } = params
  const r = annualRatePercent / 100
  const yearlySeries: { year: string; principal: number; value: number }[] = [
    {
      year: 'Y0',
      principal: Math.round(principalMinor / 100),
      value: Math.round(principalMinor / 100),
    },
  ]

  let current = principalMinor
  let contributed = principalMinor

  for (let y = 1; y <= years; y += 1) {
    if (mode === 'simple_interest') {
      contributed = principalMinor + monthlyMinor * 12 * y
      current = Math.round(principalMinor * (1 + r * y) + monthlyMinor * 12 * y)
    } else if (mode === 'compound_interest') {
      contributed += monthlyMinor * 12
      current = Math.round(current * (1 + r) + monthlyMinor * 12)
    } else if (mode === 'inflation') {
      contributed = principalMinor
      current = Math.round(principalMinor / Math.pow(1 + r, y))
    } else if (mode === 'monthly_savings') {
      contributed += monthlyMinor * 12
      current = contributed
    } else if (mode === 'emergency_fund') {
      contributed += monthlyMinor * 12
      current = contributed
    } else {
      // Fictional balanced scenario: 50% rises by r, 50% fluctuates conservatively
      contributed += monthlyMinor * 12
      const half = (current + monthlyMinor * 12) / 2
      current = Math.round(half * (1 + r) + half * (1 - r * 0.4))
    }

    yearlySeries.push({
      year: `Y${y}`,
      principal: Math.round(contributed / 100),
      value: Math.round(current / 100),
    })
  }

  const explanations: Record<LabCalculatorMode, string> = {
    simple_interest:
      'Simple interest grows only on your starting virtual principal, plus regular deposits.',
    compound_interest:
      'Compound interest earns interest on both your principal and previously earned virtual interest.',
    inflation:
      'Inflation reduces purchasing power over time—the same virtual rupees buy less at a higher price level.',
    monthly_savings:
      'Consistent monthly saving builds steadily through discipline even without interest.',
    emergency_fund:
      'An emergency buffer sets aside virtual cash for unexpected rides, repairs, or school needs.',
    fictional_investment:
      'Virtual diversification scenario showing how mixed fictional assets can grow or fluctuate (simulation only).',
  }

  return {
    endingMinor: current,
    totalContributedMinor: contributed,
    netChangeMinor: current - contributed,
    yearlySeries,
    explanation: explanations[mode],
  }
}

/**
 * Deterministic rule + statistical intelligence engine for Demo Mode.
 * Explicitly avoids fabricating ML accuracy scores or confidence probabilities.
 */
const CATEGORY_KEYWORDS: { category: string; keywords: string[] }[] = [
  { category: 'School canteen', keywords: ['canteen', 'lunch', 'snack', 'samosa', 'tea', 'coffee', 'juice', 'food', 'tiffin'] },
  { category: 'Stationery', keywords: ['pen', 'pencil', 'notebook', 'stationery', 'eraser', 'ruler', 'register', 'geometry'] },
  { category: 'Transportation', keywords: ['bus', 'metro', 'auto', 'rickshaw', 'fare', 'pass', 'ride', 'train'] },
  { category: 'Books', keywords: ['book', 'textbook', 'novel', 'workbook', 'guide', 'exam', 'tuition'] },
  { category: 'Entertainment', keywords: ['movie', 'cinema', 'concert', 'show', 'music', 'streaming', 'outing'] },
  { category: 'Games', keywords: ['game', 'chess', 'cricket', 'badminton', 'arcade', 'console', 'football'] },
  { category: 'Shopping', keywords: ['shirt', 'shoes', 'bag', 'backpack', 'watch', 'clothes', 'hoodie'] },
  { category: 'Gifts', keywords: ['gift', 'birthday', 'present', 'card', 'treat'] },
]

export function ruleCategorizeExpense(description: string): {
  category: string
  ruleMatched: string
} {
  const lower = description.toLowerCase()
  for (const rule of CATEGORY_KEYWORDS) {
    const hit = rule.keywords.find((kw) => lower.includes(kw))
    if (hit) {
      return { category: rule.category, ruleMatched: `Matched keyword "${hit}"` }
    }
  }
  return { category: 'Miscellaneous', ruleMatched: 'Default fallback category' }
}

export interface StatisticalForecast {
  dailyAverageMinor: number
  projected7DayMinor: number
  projected30DayMinor: number
  observedExpenseDays: number
  methodLabel: string
}

export interface UnusualExpenseItem {
  transactionId: string
  category: string
  description: string
  amountMinor: number
  categoryMedianMinor: number
  occurredOn: string
  reason: string
}

export function computeStatisticalInsights(
  transactions: DemoTransaction[],
  snapshot: FinancialSnapshot,
): {
  forecast: StatisticalForecast
  unusualExpenses: UnusualExpenseItem[]
  habitSummary: string[]
} {
  const expenses = transactions.filter((t) => t.kind === 'expense')
  const distinctDays = new Set(expenses.map((t) => t.occurredOn)).size
  const total90 = expenses.reduce((acc, t) => acc + t.amountMinor, 0)
  const dailyAvg = Math.round(total90 / 90)

  // Group past expenses by category to compute medians
  const byCategory: Record<string, number[]> = {}
  for (const e of expenses) {
    byCategory[e.category] = byCategory[e.category] ?? []
    byCategory[e.category].push(e.amountMinor)
  }

  const unusualExpenses: UnusualExpenseItem[] = []
  for (const e of expenses.slice(0, 25)) {
    const vals = [...(byCategory[e.category] ?? [])].sort((a, b) => a - b)
    if (vals.length < 3) continue
    const median = vals[Math.floor(vals.length / 2)]
    if (e.amountMinor > Math.max(median * 2, median + 15000)) {
      unusualExpenses.push({
        transactionId: e.id,
        category: e.category,
        description: e.description,
        amountMinor: e.amountMinor,
        categoryMedianMinor: median,
        occurredOn: e.occurredOn,
        reason: `More than 2× your typical ₹${(median / 100).toFixed(0)} ${e.category} entry.`,
      })
    }
  }

  const topCat = Object.entries(snapshot.categoryTotalsMonth).sort((a, b) => b[1] - a[1])[0]
  const habitSummary: string[] = []
  if (topCat) {
    habitSummary.push(
      `Top spending category this month is ${topCat[0]} (₹${(topCat[1] / 100).toFixed(2)}).`,
    )
  }
  const discretionaryPct =
    snapshot.currentMonthExpensesMinor > 0
      ? Math.round((snapshot.discretionaryMonthExpensesMinor * 100) / snapshot.currentMonthExpensesMinor)
      : 0
  habitSummary.push(
    `${discretionaryPct}% of this month's expenses went to wants/discretionary items.`,
  )
  habitSummary.push(
    `90-day daily expense average is ₹${(dailyAvg / 100).toFixed(2)}/day across ${distinctDays} active days.`,
  )

  return {
    forecast: {
      dailyAverageMinor: dailyAvg,
      projected7DayMinor: dailyAvg * 7,
      projected30DayMinor: dailyAvg * 30,
      observedExpenseDays: distinctDays,
      methodLabel: '90-day statistical moving average (simulation)',
    },
    unusualExpenses: unusualExpenses.slice(0, 4),
    habitSummary,
  }
}
