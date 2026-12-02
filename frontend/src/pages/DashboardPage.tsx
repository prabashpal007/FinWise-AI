import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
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
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  GraduationCap,
  PiggyBank,
  Plus,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { api } from '../services/api'
import { formatCompactMoney, formatMoney, offsetDateISO, todayISO } from '../utils/money'
import {
  AlertBanner,
  EmptyState,
  LoadingPanel,
  PageHeader,
  PageMotion,
  StatCard,
} from '../components/ui'

const CHART_COLORS = ['#10b981', '#8b5cf6', '#0ea5e9', '#f59e0b', '#ec4899', '#6366f1']

export function DashboardPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(30)
  const [seeding, setSeeding] = useState(false)
  const [seedNotice, setSeedNotice] = useState<string | null>(null)

  const start = offsetDateISO(-(rangeDays - 1))
  const end = todayISO()

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard', start, end],
    queryFn: () => api.getDashboard(start, end),
  })

  const populateSamplePractice = async () => {
    setSeeding(true)
    setSeedNotice(null)
    try {
      await api.saveAllowance({
        amount_minor: 50000,
        frequency: 'weekly',
        next_date: offsetDateISO(5),
      })
      const sampleEntries = [
        { kind: 'income' as const, amount_minor: 150000, category: 'Allowance', description: 'Monthly pocket money (synthetic demo)', occurred_on: offsetDateISO(-14), recurring: 'none' as const },
        { kind: 'income' as const, amount_minor: 50000, category: 'Allowance', description: 'Weekly allowance (synthetic demo)', occurred_on: offsetDateISO(-7), recurring: 'none' as const },
        { kind: 'expense' as const, amount_minor: 6500, category: 'Food', description: 'School canteen lunch (synthetic demo)', occurred_on: offsetDateISO(-13), recurring: 'none' as const },
        { kind: 'expense' as const, amount_minor: 4000, category: 'Transport', description: 'Bus pass top-up (synthetic demo)', occurred_on: offsetDateISO(-11), recurring: 'none' as const },
        { kind: 'expense' as const, amount_minor: 12000, category: 'Stationery', description: 'Lab notebooks and pens (synthetic demo)', occurred_on: offsetDateISO(-9), recurring: 'none' as const },
        { kind: 'expense' as const, amount_minor: 8500, category: 'Food', description: 'Snacks with friends (synthetic demo)', occurred_on: offsetDateISO(-6), recurring: 'none' as const },
        { kind: 'expense' as const, amount_minor: 15000, category: 'Education', description: 'Science workbook (synthetic demo)', occurred_on: offsetDateISO(-4), recurring: 'none' as const },
        { kind: 'expense' as const, amount_minor: 7500, category: 'Entertainment', description: 'Weekend movie matinee (synthetic demo)', occurred_on: offsetDateISO(-2), recurring: 'none' as const },
        { kind: 'expense' as const, amount_minor: 4500, category: 'Transport', description: 'Metro card ride (synthetic demo)', occurred_on: offsetDateISO(-1), recurring: 'none' as const },
      ]
      for (const item of sampleEntries) {
        await api.createTransaction(item, true)
      }
      const goal = await api.createSavingsGoal({
        name: 'Robotics Kit',
        target_minor: 120000,
        target_date: offsetDateISO(60),
        priority: 'high',
        icon: 'cpu',
      })
      await api.allocateToGoal(goal.id, 40000)
      await api.saveBudgets({ Food: 30000, Transport: 15000, Education: 25000, Entertainment: 15000 })
      await queryClient.invalidateQueries()
      setSeedNotice('Loaded synthetic practice month into your local SQLite ledger.')
    } catch (err) {
      setSeedNotice(err instanceof Error ? err.message : 'Could not populate sample data.')
    } finally {
      setSeeding(false)
    }
  }

  if (isLoading) return <LoadingPanel label="Computing your balance and charts..." />
  if (error) {
    return (
      <AlertBanner
        kind="error"
        title="Could not load dashboard"
        message={error instanceof Error ? error.message : 'Unexpected error'}
      />
    )
  }
  if (!data) return null

  const hasActivity = data.income_minor > 0 || data.expense_minor > 0 || data.goals.length > 0
  const chartData = data.daily.map((d) => ({
    date: d.date.slice(5),
    income: Number((d.income_minor / 100).toFixed(2)),
    expense: Number((d.expense_minor / 100).toFixed(2)),
  }))

  const categoryChartData = data.categories.slice(0, 6).map((c) => ({
    name: c.category,
    amount: Number((c.amount_minor / 100).toFixed(2)),
  }))

  return (
    <PageMotion>
      <PageHeader
        title="Financial Overview"
        subtitle="Real-time integer-paise summary backed by your ledger, goals, and allowance plan."
        actions={
          <>
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 p-1">
              {([7, 30, 90] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRangeDays(days)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                    rangeDays === days
                      ? 'bg-emerald-500 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {days}D
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigate('/ledger')}
              className="btn-primary text-xs py-2"
            >
              <Plus className="w-4 h-4" /> Record Entry
            </button>
          </>
        }
      />

      {seedNotice && (
        <div className="mb-5">
          <AlertBanner
            kind="info"
            message={seedNotice}
            onDismiss={() => setSeedNotice(null)}
          />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Available to Spend"
          value={formatMoney(data.available_minor)}
          hint="Balance minus goal reserves"
          icon={<Wallet className="w-5 h-5" />}
          tone="emerald"
        />
        <StatCard
          label="Recorded Balance"
          value={formatMoney(data.balance_minor)}
          hint={`In ${formatCompactMoney(data.income_minor)} · Out ${formatCompactMoney(data.expense_minor)}`}
          icon={
            data.balance_minor >= 0 ? (
              <ArrowUpRight className="w-5 h-5" />
            ) : (
              <ArrowDownRight className="w-5 h-5" />
            )
          }
          tone="navy"
        />
        <StatCard
          label="Reserved in Goals"
          value={formatMoney(data.allocated_minor)}
          hint={`${data.goals.length} active savings goal${data.goals.length === 1 ? '' : 's'}`}
          icon={<PiggyBank className="w-5 h-5" />}
          tone="purple"
        />
        <StatCard
          label="30-Day Spending"
          value={formatMoney(data.month_minor)}
          hint={`Last 7 days: ${formatCompactMoney(data.week_minor)}`}
          icon={<TrendingUp className="w-5 h-5" />}
          tone="amber"
        />
      </div>

      {!hasActivity ? (
        <EmptyState
          icon={<Sparkles className="w-6 h-6" />}
          title="Your ledger is ready for its first entry"
          description="Record your pocket money and expenses in Ledger & Voice, or load a clearly labeled synthetic practice month to explore charts and projections right away."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={() => navigate('/ledger')} className="btn-primary">
                <Plus className="w-4 h-4" /> Add First Transaction
              </button>
              <button
                type="button"
                disabled={seeding}
                onClick={() => void populateSamplePractice()}
                className="btn-secondary"
              >
                {seeding ? 'Populating...' : 'Load Synthetic Practice Month'}
              </button>
            </div>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="card-surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-l-emerald-500">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Spending Pattern Insight
              </p>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100 mt-1">
                {data.insight}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-navy-850 text-slate-700 dark:text-slate-300">
                <CalendarClock className="w-4 h-4 text-emerald-500" />
                <span>
                  Next allowance:{' '}
                  <strong>{data.upcoming_allowance ?? 'Not scheduled'}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/learn')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/10 text-violet-700 dark:text-violet-300 font-medium hover:bg-violet-500/20 transition"
              >
                <GraduationCap className="w-4 h-4" />
                <span>{data.learning_progress} lessons done</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 card-surface p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-semibold text-base text-slate-900 dark:text-white">
                    Cashflow Timeline ({rangeDays} Days)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Daily recorded income vs expenses (₹)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Refresh
                </button>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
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
                      fill="url(#incomeGrad)"
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="expense"
                      name="Expense (₹)"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      fill="url(#expenseGrad)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 card-surface p-5">
              <h2 className="font-semibold text-base text-slate-900 dark:text-white">
                Top Expense Categories
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Distribution across this {rangeDays}-day window (₹)
              </p>
              {categoryChartData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                  No expenses recorded in this window.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryChartData} layout="vertical" margin={{ left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                      <XAxis type="number" tick={{ fontSize: 11 }} stroke="#64748b" />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={90}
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
                        {categoryChartData.map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card-surface p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-base text-slate-900 dark:text-white">
                  Savings Goals
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/planning')}
                  className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Manage Goals
                </button>
              </div>
              {data.goals.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No savings goals yet. Set a target date in Budgets & Goals.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.goals.map((g) => (
                    <div
                      key={g.id}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200/70 dark:border-slate-800/70"
                    >
                      <div className="flex items-center justify-between text-sm font-medium">
                        <span className="text-slate-900 dark:text-white">{g.name}</span>
                        <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatMoney(g.allocated_minor)} / {formatMoney(g.target_minor)}
                        </span>
                      </div>
                      <div className="mt-2 h-2 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-violet-500 rounded-full transition-all"
                          style={{ width: `${Math.min(100, g.progress_percent)}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>Target: {g.target_date}</span>
                        <span>
                          {g.feasible ? 'On track' : 'Needs pace adjustment'} ({g.progress_percent}%)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card-surface p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-base text-slate-900 dark:text-white">
                  Budget Utilization
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/planning')}
                  className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Adjust Caps
                </button>
              </div>
              {data.budget_utilization.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No custom category caps configured yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.budget_utilization.map((b) => {
                    const pct = b.percent ?? 0
                    const over = pct > 100
                    return (
                      <div key={b.category} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-medium">
                          <span className="text-slate-700 dark:text-slate-200">{b.category}</span>
                          <span
                            className={`tabular-nums ${
                              over
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {formatMoney(b.spent_minor)} / {formatMoney(b.limit_minor)}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              over ? 'bg-rose-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </PageMotion>
  )
}
