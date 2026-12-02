import { useNavigate } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  Coins,
  CreditCard,
  PiggyBank,
  Plus,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { useFinWise } from '../store/FinWiseContext'
import { addDaysISO } from '../lib/finance/math'
import { formatCompactMoney, formatMoney } from '../utils/money'
import { PageHeader, PageMotion, StatCard } from '../components/ui'

const CHART_COLORS = ['#10b981', '#8b5cf6', '#0ea5e9', '#f59e0b', '#ec4899', '#6366f1']

export function OverviewPage() {
  const navigate = useNavigate()
  const {
    today,
    state,
    snapshot,
    goalsComputed,
    wellness,
    budgetPlan,
    insights,
  } = useFinWise()

  // Build 30-day daily spending & income series from actual transactions
  const dailySeries = (() => {
    const start = addDaysISO(today, -29)
    const map: Record<string, { income: number; expense: number }> = {}
    for (let i = 0; i < 30; i += 1) {
      map[addDaysISO(start, i)] = { income: 0, expense: 0 }
    }
    for (const tx of state.transactions) {
      if (map[tx.occurredOn]) {
        map[tx.occurredOn][tx.kind] += tx.amountMinor
      }
    }
    return Object.entries(map).map(([date, val]) => ({
      date: date.slice(5),
      income: Number((val.income / 100).toFixed(2)),
      expense: Number((val.expense / 100).toFixed(2)),
    }))
  })()

  const categoryBreakdown = Object.entries(snapshot.categoryTotalsMonth)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, minor]) => ({
      name,
      amount: Number((minor / 100).toFixed(2)),
    }))

  const recentTransactions = state.transactions.slice(0, 5)

  return (
    <PageMotion>
      <PageHeader
        title={`Welcome back, ${state.profile.name}`}
        subtitle="Everything below updates live from your local ledger, budgets, and savings goals."
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate('/mentor')}
              className="btn-accent text-xs py-2"
            >
              <Sparkles className="w-4 h-4" /> Ask AI Mentor
            </button>
            <button
              type="button"
              onClick={() => navigate('/transactions')}
              className="btn-primary text-xs py-2"
            >
              <Plus className="w-4 h-4" /> Add Transaction
            </button>
          </>
        }
      />

      {/* 5 Core Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <StatCard
          label="Pocket Money (Month)"
          value={formatMoney(snapshot.monthlyPocketMoneyMinor)}
          hint={`Prior savings: ${formatCompactMoney(snapshot.previousSavingsMinor)}`}
          icon={<Coins className="w-5 h-5" />}
          tone="navy"
        />
        <StatCard
          label="Available Funds"
          value={formatMoney(snapshot.availableFundsMinor)}
          hint="Current balance"
          icon={<ArrowUpRight className="w-5 h-5" />}
          tone="emerald"
        />
        <StatCard
          label="Monthly Expenses"
          value={formatMoney(snapshot.currentMonthExpensesMinor)}
          hint="Current month spent"
          icon={<CreditCard className="w-5 h-5" />}
          tone="amber"
        />
        <StatCard
          label="Allocated Savings"
          value={formatMoney(snapshot.allocatedSavingsMinor)}
          hint={`Across ${goalsComputed.length} goals`}
          icon={<PiggyBank className="w-5 h-5" />}
          tone="purple"
        />
        <StatCard
          label="Spendable Balance"
          value={formatMoney(snapshot.spendableBalanceMinor)}
          hint="Safe to spend or allocate"
          icon={<Wallet className="w-5 h-5" />}
          tone="emerald"
        />
      </div>

      {/* Explainable Wellness Score + Upcoming Allowance & Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-5 card-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Financial Wellness Score
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {wellness.score}
                </span>
                <span className="text-sm text-slate-500">/ 100</span>
                <span className="ml-2 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                  {wellness.label}
                </span>
              </div>
            </div>
            <ShieldCheck className="w-8 h-8 text-emerald-500" />
          </div>

          <div className="space-y-2.5">
            {wellness.factors.map((f) => (
              <div key={f.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-200">{f.name}</span>
                  <span className="tabular-nums text-slate-500">
                    {f.points}/{f.maxPoints} pts
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-violet-500"
                    style={{ width: `${Math.round((f.points / f.maxPoints) * 100)}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{f.explanation}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 card-surface p-5 flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-base text-slate-900 dark:text-white">
                Personalized Financial Insights
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Computed from your 90-day transaction history & budget plan (rule-based analysis)
              </p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-xs">
              <CalendarClock className="w-4 h-4 text-emerald-500" />
              <span>
                Next allowance: <strong>{state.profile.nextAllowanceDate}</strong> (
                {formatCompactMoney(state.profile.monthlyAllowanceMinor)})
              </span>
            </div>
          </div>

          <ul className="space-y-2 text-sm">
            {insights.habitSummary.map((line, i) => (
              <li
                key={i}
                className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200/70 dark:border-slate-800/70 text-slate-700 dark:text-slate-200"
              >
                {line}
              </li>
            ))}
          </ul>

          {budgetPlan.overspentCategories.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Over budget cap in: <strong>{budgetPlan.overspentCategories.join(', ')}</strong>.
                Review Budget Planner to rebalance.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-7 card-surface p-5">
          <h2 className="font-semibold text-base text-slate-900 dark:text-white">
            30-Day Spending & Allowance Trend
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Daily recorded income vs expenses (₹)
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySeries}>
                <defs>
                  <linearGradient id="ovIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ovExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Income (₹)"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#ovIncome)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="Expense (₹)"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  fill="url(#ovExpense)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 card-surface p-5">
          <h2 className="font-semibold text-base text-slate-900 dark:text-white">
            Current Month Expense Breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Top spending categories (₹)
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={105}
                  tick={{ fontSize: 11 }}
                  stroke="#64748b"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="amount" name="Spent (₹)" radius={[0, 6, 6, 0]} isAnimationActive={false}>
                  {categoryBreakdown.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Transactions, Savings Goals, Budget Utilization */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              Recent Transactions
            </h2>
            <button
              type="button"
              onClick={() => navigate('/transactions')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-xs">
            {recentTransactions.map((tx) => (
              <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-white truncate">
                    {tx.description || tx.category}
                  </p>
                  <p className="text-slate-500">
                    {tx.category} · {tx.occurredOn}
                  </p>
                </div>
                <span
                  className={`font-semibold tabular-nums shrink-0 ${
                    tx.kind === 'income'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {tx.kind === 'income' ? '+' : '-'}
                  {formatMoney(tx.amountMinor)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              Savings Goals
            </h2>
            <button
              type="button"
              onClick={() => navigate('/savings')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Manage
            </button>
          </div>
          <div className="space-y-3">
            {goalsComputed.map((g) => (
              <div key={g.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-800 dark:text-slate-200">{g.name}</span>
                  <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCompactMoney(g.allocatedMinor)} / {formatCompactMoney(g.targetMinor)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-violet-500"
                    style={{ width: `${g.progressPercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              Budget Utilization
            </h2>
            <button
              type="button"
              onClick={() => navigate('/budgets')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Edit limits
            </button>
          </div>
          <div className="space-y-2.5">
            {budgetPlan.recommendations.slice(0, 5).map((b) => (
              <div key={b.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 dark:text-slate-300">{b.category}</span>
                  <span
                    className={`tabular-nums ${
                      b.overspent ? 'text-rose-500 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {formatCompactMoney(b.spentMinor)} / {formatCompactMoney(b.currentLimitMinor)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${b.overspent ? 'bg-rose-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min(100, b.utilizationPercent)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageMotion>
  )
}
