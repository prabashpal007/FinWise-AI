import { addDaysISO } from '../lib/finance/math'
import {
  DEMO_EXPENSE_CATEGORIES,
  type DemoState,
  type DemoTransaction,
} from '../types/domain'
import { todayISO } from '../utils/money'

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const SAMPLE_DESCRIPTIONS: Record<string, string[]> = {
  'School canteen': ['Canteen masala dosa & juice', 'Lunch samosa and lemon tea', 'Canteen sandwich', 'Mid-day fruit cup'],
  Stationery: ['Graph notebook and gel pens', 'Geometry compass refill', 'Chart paper & markers', 'Highlighters pack'],
  Transportation: ['School bus pass top-up', 'Metro smartcard recharge', 'Auto fare to library', 'Cycle tire repair'],
  Entertainment: ['Weekend matinee ticket', 'Music concert pass', 'School fest entry', 'Bowling with friends'],
  Shopping: ['Insulated water bottle', 'Sports socks pair', 'Backpack rain cover', 'Desk organizer'],
  Games: ['Badminton shuttlecocks tube', 'Chess club fee', 'Table tennis balls', 'Board game share'],
  Books: ['Science Olympiad workbook', 'English literature novel', 'Math practice guide', 'History reference book'],
  Gifts: ['Friend birthday card', 'Teacher’s day gift pool', 'Sibling chocolate treat', 'Farewell card'],
  Miscellaneous: ['Lab manual printouts', 'ID card lanyard', 'Photocopy bundle', 'Locker spare key'],
}

function clampMonthDate(todayStr: string, dayOffsetFromStart: number): string {
  const [y, m, d] = todayStr.split('-').map(Number)
  const day = Math.min(d, Math.max(1, dayOffsetFromStart))
  return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function buildSeedTransactions(todayStr: string): DemoTransaction[] {
  const rng = mulberry32(20261203)
  const [y, m] = todayStr.split('-').map(Number)
  const firstOfCurrentMonth = `${y}-${String(m).padStart(2, '0')}-01`

  // Prior two months dates strictly before firstOfCurrentMonth
  const prev1Date = new Date(y, m - 2, 1)
  const prev2Date = new Date(y, m - 3, 1)
  const fmt = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`

  const transactions: DemoTransaction[] = []

  // Current month pocket money: ₹3,000 (300,000 paise)
  transactions.push({
    id: 'tx-cur-allowance',
    kind: 'income',
    amountMinor: 300000,
    category: 'Pocket Money',
    description: 'Monthly pocket money from parents',
    occurredOn: firstOfCurrentMonth,
    recurring: 'monthly',
  })

  // Current month expenses summing to EXACTLY ₹1,250 (125,000 paise)
  const currentMonthPlan: { category: string; amountMinor: number; desc: string; day: number }[] = [
    { category: 'School canteen', amountMinor: 18000, desc: 'Canteen lunch & juice', day: 1 },
    { category: 'Transportation', amountMinor: 15000, desc: 'School bus pass top-up', day: 1 },
    { category: 'Stationery', amountMinor: 12000, desc: 'Notebooks and gel pens', day: 2 },
    { category: 'Books', amountMinor: 25000, desc: 'Science Olympiad workbook', day: 2 },
    { category: 'Entertainment', amountMinor: 20000, desc: 'Weekend movie ticket', day: 2 },
    { category: 'Games', amountMinor: 15000, desc: 'Badminton shuttlecocks', day: 3 },
    { category: 'Shopping', amountMinor: 12000, desc: 'School water bottle', day: 3 },
    { category: 'Gifts', amountMinor: 5000, desc: 'Birthday card for friend', day: 3 },
    { category: 'Miscellaneous', amountMinor: 3000, desc: 'Lab manual printouts', day: 3 },
  ]

  currentMonthPlan.forEach((item, idx) => {
    transactions.push({
      id: `tx-cur-exp-${idx + 1}`,
      kind: 'expense',
      amountMinor: item.amountMinor,
      category: item.category,
      description: item.desc,
      occurredOn: clampMonthDate(todayStr, item.day),
      recurring: 'none',
    })
  })

  // Prior 2 months: ₹3,000 income each month = ₹6,000 total prior income
  transactions.push({
    id: 'tx-prev1-allowance',
    kind: 'income',
    amountMinor: 300000,
    category: 'Pocket Money',
    description: 'Monthly pocket money',
    occurredOn: fmt(prev1Date),
    recurring: 'monthly',
  })
  transactions.push({
    id: 'tx-prev2-allowance',
    kind: 'income',
    amountMinor: 300000,
    category: 'Pocket Money',
    description: 'Monthly pocket money',
    occurredOn: fmt(prev2Date),
    recurring: 'monthly',
  })

  // Prior 2 months expenses must sum to EXACTLY ₹5,500 (550,000 paise)
  // so Previous month savings = ₹6,000 - ₹5,500 = ₹500 (50,000 paise).
  const targetPriorTotal = 550000
  const priorSlots = 32
  const rawWeights: number[] = []
  for (let i = 0; i < priorSlots; i += 1) {
    rawWeights.push(0.5 + rng())
  }
  const weightSum = rawWeights.reduce((a, b) => a + b, 0)
  let allocatedPrior = 0
  const priorStartDays = addDaysISO(firstOfCurrentMonth, -58)

  for (let i = 0; i < priorSlots; i += 1) {
    const isLast = i === priorSlots - 1
    const rawMinor = isLast
      ? targetPriorTotal - allocatedPrior
      : Math.round((rawWeights[i] / weightSum) * targetPriorTotal / 100) * 100
    allocatedPrior += rawMinor

    const category = DEMO_EXPENSE_CATEGORIES[i % DEMO_EXPENSE_CATEGORIES.length]
    const options = SAMPLE_DESCRIPTIONS[category] ?? ['General school expense']
    const desc = options[Math.floor(rng() * options.length)]
    const dayOffset = Math.min(56, Math.floor((i / priorSlots) * 57))
    const occurredOn = addDaysISO(priorStartDays, dayOffset)

    transactions.push({
      id: `tx-hist-${i + 1}`,
      kind: 'expense',
      amountMinor: rawMinor,
      category,
      description: desc,
      occurredOn,
      recurring: 'none',
    })
  }

  return transactions.sort((a, b) => b.occurredOn.localeCompare(a.occurredOn))
}

export function createInitialDemoState(todayStr = todayISO()): DemoState {
  const nextMonthFirst = (() => {
    const [y, m] = todayStr.split('-').map(Number)
    const dt = new Date(y, m, 1)
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-01`
  })()

  return {
    profile: {
      id: 'alex-demo-student',
      name: 'Alex',
      age: 16,
      role: 'student',
      language: 'English',
      knowledgeLevel: 'beginner',
      monthlyAllowanceMinor: 300000, // ₹3,000
      nextAllowanceDate: nextMonthFirst,
      allowanceFrequency: 'monthly',
    },
    transactions: buildSeedTransactions(todayStr),
    budgets: {
      'School canteen': 45000,
      Stationery: 25000,
      Transportation: 30000,
      Entertainment: 30000,
      Shopping: 25000,
      Games: 20000,
      Books: 35000,
      Gifts: 15000,
      Miscellaneous: 15000,
    },
    goals: [
      {
        id: 'goal-headphones',
        name: 'Headphones',
        targetMinor: 250000, // ₹2,500
        allocatedMinor: 35000, // ₹350
        targetDate: addDaysISO(todayStr, 75),
        priority: 'high',
        icon: 'headphones',
      },
      {
        id: 'goal-bicycle',
        name: 'Bicycle',
        targetMinor: 800000, // ₹8,000
        allocatedMinor: 25000, // ₹250
        targetDate: addDaysISO(todayStr, 210),
        priority: 'medium',
        icon: 'bike',
      },
      {
        id: 'goal-school-trip',
        name: 'School trip',
        targetMinor: 300000, // ₹3,000
        allocatedMinor: 15000, // ₹150
        targetDate: addDaysISO(todayStr, 90),
        priority: 'high',
        icon: 'compass',
      },
    ],
    completedLessonIds: ['lesson-needs-wants'],
    quizAttemptsCount: 1,
    xpBonus: 0,
    groups: [
      {
        id: 'group-science-fair',
        name: 'Science Fair Project',
        members: [
          { id: 'mem-alex', name: 'Alex' },
          { id: 'mem-maya', name: 'Maya' },
          { id: 'mem-rohan', name: 'Rohan' },
        ],
        expenses: [
          {
            id: 'gexp-1',
            description: 'Display board and acrylic colors',
            amountMinor: 36000, // ₹360
            payerId: 'mem-alex',
            method: 'equal',
            splits: {
              'mem-alex': 12000,
              'mem-maya': 12000,
              'mem-rohan': 12000,
            },
            createdAt: addDaysISO(todayStr, -2),
          },
          {
            id: 'gexp-2',
            description: 'LED circuit sensors',
            amountMinor: 24000, // ₹240
            payerId: 'mem-maya',
            method: 'equal',
            splits: {
              'mem-alex': 8000,
              'mem-maya': 8000,
              'mem-rohan': 8000,
            },
            createdAt: addDaysISO(todayStr, -1),
          },
        ],
      },
    ],
    mentorHistory: [
      {
        id: 'msg-welcome',
        role: 'assistant',
        language: 'en',
        timestamp: new Date().toISOString(),
        sourceLabel: 'AI Mentor — Simulation Mode',
        text: "Hi Alex! I'm your FinWise AI Mentor running in local Simulation Mode. Ask me about affordability, where your pocket money is going, saving strategies, or concepts like compound interest and inflation.",
        followUps: [
          'Can I afford headphones worth ₹800?',
          'How much money do I have left?',
          'Where am I spending the most money?',
        ],
      },
    ],
    theme: 'dark',
  }
}
