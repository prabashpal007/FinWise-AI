import type { DemoChallenge, DemoLesson } from '../types/domain'

export const DEMO_LESSONS: DemoLesson[] = [
  {
    id: 'lesson-needs-wants',
    topic: 'Needs versus wants',
    level: 'Beginner',
    title: 'Needs vs. Wants in School Life',
    summary: 'Prioritize essentials before fun extras.',
    explanation:
      'A need keeps daily life and school going—like bus fare, lunch, or required notebooks. A want adds enjoyment, like game skins or extra snacks. Good budgeting protects needs first.',
    workedExample:
      'You have ₹200 left before Friday. Bus fare home costs ₹60 and lunch costs ₹80. Only ₹60 remains for optional treats.',
    tryItPrompt: 'List your top 3 expenses this week and tag each as a Need or a Want.',
    question: 'Which expense should a student protect first when pocket money is tight?',
    options: ['New game upgrade', 'Bus fare home from school', 'Collectible stickers'],
    correctIndex: 1,
    feedback: 'Bus fare is an essential daily need that ensures you get home safely.',
    xpReward: 25,
  },
  {
    id: 'lesson-budgeting',
    topic: 'Budgeting',
    level: 'Beginner',
    title: 'Build a Weekly Pocket-Money Budget',
    summary: 'Give every rupee a job before the week starts.',
    explanation:
      'Dividing monthly or weekly pocket money across essential costs, savings goals, and flexible spending prevents running dry mid-month.',
    workedExample:
      'With ₹3,000 for 30 days, reserving ₹750 for goals and ₹900 for essentials leaves ₹1,350 (₹45/day) for flexible spending.',
    tryItPrompt: 'Open Budget Planner and check how your daily limit changes when you raise a goal.',
    question: 'With ₹700 spendable for a 7-day week after essentials and savings, what is your daily budget?',
    options: ['₹100/day', '₹140/day', '₹70/day'],
    correctIndex: 0,
    feedback: '₹700 divided equally across 7 days equals ₹100 per day.',
    xpReward: 25,
  },
  {
    id: 'lesson-saving',
    topic: 'Saving money',
    level: 'Beginner',
    title: 'Pay Yourself First for Goals',
    summary: 'Reserve savings as soon as pocket money arrives.',
    explanation:
      'Saving whatever is left at the end of the month often leaves zero. Allocating a small, realistic amount to your goal on day 1 locks in progress.',
    workedExample:
      'Setting aside ₹250 every month turns into ₹3,000 in 12 months—enough for a school trip without last-minute stress.',
    tryItPrompt: 'Allocate ₹100 in Savings Goals and see your Spendable Balance update.',
    question: 'To save ₹2,400 over 6 months, how much should you set aside each month?',
    options: ['₹300/month', '₹400/month', '₹600/month'],
    correctIndex: 1,
    feedback: '₹2,400 divided across 6 months equals ₹400 per month.',
    xpReward: 25,
  },
  {
    id: 'lesson-banking',
    topic: 'Banking fundamentals',
    level: 'Beginner',
    title: 'Reading a Bank Statement',
    summary: 'Track credits, debits, and closing balance.',
    explanation:
      'A bank statement lists deposits (credits), withdrawals/payments (debits), and the running balance. Reviewing it catches mistakes early.',
    workedExample:
      'Opening balance ₹1,000 + ₹500 birthday deposit - ₹180 book purchase = ₹1,320 closing balance.',
    tryItPrompt: 'Check your last 5 transactions in Transactions to verify your running balance.',
    question: 'An account starts at ₹800, adds ₹400, and has a ₹150 debit. What is the closing balance?',
    options: ['₹1,050', '₹1,350', '₹950'],
    correctIndex: 0,
    feedback: '₹800 + ₹400 - ₹150 equals ₹1,050.',
    xpReward: 25,
  },
  {
    id: 'lesson-simple-interest',
    topic: 'Simple interest',
    level: 'Intermediate',
    title: 'How Simple Interest Works',
    summary: 'Interest calculated strictly on the starting principal.',
    explanation:
      'Simple interest uses the formula Principal × Rate × Time. Each year earns the exact same amount because earlier interest is not added to the base.',
    workedExample:
      '₹1,000 at 8% simple interest earns ₹80 every year, reaching ₹1,160 after 2 years.',
    tryItPrompt: 'Compare Simple Interest vs Compound Interest in Money Lab over 10 years.',
    question: 'What is ₹500 after 2 years at 10% annual simple interest?',
    options: ['₹600', '₹605', '₹550'],
    correctIndex: 0,
    feedback: '10% of ₹500 is ₹50/year, so 2 years add ₹100 to reach ₹600.',
    xpReward: 30,
  },
  {
    id: 'lesson-compound-interest',
    topic: 'Compound interest',
    level: 'Intermediate',
    title: 'The Snowball Effect of Compounding',
    summary: 'Earning interest on both principal and past interest.',
    explanation:
      'With compound interest, each year’s interest joins the principal. Over long timelines, growth curves upward faster than simple interest.',
    workedExample:
      '₹100 at 10% compounded annually becomes ₹110 in year 1 and ₹121 in year 2 (earning ₹11 in year 2).',
    tryItPrompt: 'Test ₹1,000 at 10% for 15 years in Money Lab.',
    question: '₹100 grows at 10% compound interest annually. What is the value after 2 years?',
    options: ['₹120', '₹121', '₹130'],
    correctIndex: 1,
    feedback: 'Year 1 gives ₹110; Year 2 adds 10% of ₹110 (₹11) for ₹121.',
    xpReward: 30,
  },
  {
    id: 'lesson-inflation',
    topic: 'Inflation',
    level: 'Intermediate',
    title: 'Inflation & Purchasing Power',
    summary: 'Why prices rise over time and what cash buys.',
    explanation:
      'Inflation means the general price level rises over time. Cash sitting idle buys slightly less each year if prices climb faster than interest.',
    workedExample:
      'If a canteen combo rises from ₹100 to ₹106 (6% inflation), ₹100 no longer covers the full combo.',
    tryItPrompt: 'Run the Inflation calculator in Money Lab with 6% over 10 years.',
    question: 'When inflation is 5% and your cash earns 0%, what happens to purchasing power?',
    options: ['It buys more items', 'It buys fewer items', 'It stays identical'],
    correctIndex: 1,
    feedback: 'Higher prices mean the same ₹100 buys fewer goods.',
    xpReward: 30,
  },
  {
    id: 'lesson-digital-payments',
    topic: 'Digital payments',
    level: 'Intermediate',
    title: 'Verify Every Digital Payment Prompt',
    summary: 'Approving a PIN or collect request sends money out.',
    explanation:
      'Receiving money never requires entering a PIN or approving a collect request. Always check the recipient name, amount, and whether the action sends or receives.',
    workedExample:
      'A popup claims "Enter PIN to claim ₹500 prize". Entering a PIN actually authorizes a debit.',
    tryItPrompt: 'Practice pausing for 10 seconds before tapping confirm on any payment screen.',
    question: 'Do you ever need to approve a payment collect request to receive prize money?',
    options: ['Yes, always approve quickly', 'No—decline it and verify with a trusted adult'],
    correctIndex: 1,
    feedback: 'Approving a collect request sends money out of an account, never in.',
    xpReward: 30,
  },
  {
    id: 'lesson-fraud',
    topic: 'Financial fraud awareness',
    level: 'Advanced',
    title: 'Spot Phishing, OTP Scams & Fake Urgency',
    summary: 'Protect OTPs, passwords, and resist countdown pressure.',
    explanation:
      'Scammers create fake urgency ("account closes in 5 minutes!") or promise guaranteed doubled money. Never share one-time codes or passwords, even with someone claiming to be a friend or school staff.',
    workedExample:
      'A message says "Class trip refund ready—reply with OTP." Legitimate schools never ask for your OTP.',
    tryItPrompt: 'Review your safety checklist before sharing any code online.',
    question: 'A caller asks for a one-time code to unlock a scholarship reward. What should you do?',
    options: [
      'Share the code so you do not miss out',
      'Keep the code private, hang up, and inform a trusted adult',
    ],
    correctIndex: 1,
    feedback: 'Never share OTPs or passwords with anyone; involve a trusted adult immediately.',
    xpReward: 35,
  },
]

export const BADGE_DEFINITIONS = [
  {
    id: 'badge-first-lesson',
    name: 'First Lesson',
    description: 'Completed your first financial literacy quiz.',
    rule: (ctx: { completedLessons: number; txCount: number; goalsCount: number; groupsCount: number }) =>
      ctx.completedLessons >= 1,
  },
  {
    id: 'badge-budget-pro',
    name: 'Budget Architect',
    description: 'Mastered at least 3 financial literacy modules.',
    rule: (ctx: { completedLessons: number; txCount: number; goalsCount: number; groupsCount: number }) =>
      ctx.completedLessons >= 3,
  },
  {
    id: 'badge-goal-builder',
    name: 'Goal Builder',
    description: 'Maintained active savings goals with allocated funds.',
    rule: (ctx: { completedLessons: number; txCount: number; goalsCount: number; groupsCount: number }) =>
      ctx.goalsCount >= 1,
  },
  {
    id: 'badge-ledger-tracker',
    name: 'Consistent Tracker',
    description: 'Tracked 25+ transactions across your ledger.',
    rule: (ctx: { completedLessons: number; txCount: number; goalsCount: number; groupsCount: number }) =>
      ctx.txCount >= 25,
  },
  {
    id: 'badge-team-splitter',
    name: 'Fair Splitter',
    description: 'Used the Group Expense Splitter for shared costs.',
    rule: (ctx: { completedLessons: number; txCount: number; goalsCount: number; groupsCount: number }) =>
      ctx.groupsCount >= 1,
  },
  {
    id: 'badge-finance-scholar',
    name: 'FinWise Scholar',
    description: 'Completed all 9 financial education lessons.',
    rule: (ctx: { completedLessons: number; txCount: number; goalsCount: number; groupsCount: number }) =>
      ctx.completedLessons >= 9,
  },
]

export function buildWeeklyChallenges(ctx: {
  completedLessons: number
  recentTxCount: number
  goalsAllocatedCount: number
}): DemoChallenge[] {
  return [
    {
      id: 'chal-lessons',
      title: 'Complete 2 Lessons This Week',
      description: 'Finish any two modules and pass their quizzes in Money Lab or Achievements.',
      targetCount: 2,
      currentCount: Math.min(2, ctx.completedLessons),
      xpReward: 40,
      completed: ctx.completedLessons >= 2,
    },
    {
      id: 'chal-track',
      title: 'Log 5 Expenses This Month',
      description: 'Keep your pocket-money ledger up to date for accurate mentor insights.',
      targetCount: 5,
      currentCount: Math.min(5, ctx.recentTxCount),
      xpReward: 30,
      completed: ctx.recentTxCount >= 5,
    },
    {
      id: 'chal-goals',
      title: 'Fund 3 Savings Goals',
      description: 'Allocate pocket money toward at least three personal targets.',
      targetCount: 3,
      currentCount: Math.min(3, ctx.goalsAllocatedCount),
      xpReward: 35,
      completed: ctx.goalsAllocatedCount >= 3,
    },
  ]
}
