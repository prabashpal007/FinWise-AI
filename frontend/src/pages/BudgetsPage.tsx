import { useEffect, useState, type FormEvent } from 'react'
import { AlertTriangle, Calendar, CheckCircle2, Sparkles, Wallet } from 'lucide-react'
import { useFinWise } from '../store/FinWiseContext'
import { DEMO_EXPENSE_CATEGORIES } from '../types/domain'
import { formatMoney, paiseToInput, parseRupeesToPaise } from '../utils/money'
import { AlertBanner, PageHeader, PageMotion, StatCard } from '../components/ui'

export function BudgetsPage() {
  const { state, snapshot, budgetPlan, updateAllBudgets } = useFinWise()
  const [inputs, setInputs] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    const next: Record<string, string> = {}
    for (const cat of DEMO_EXPENSE_CATEGORIES) {
      next[cat] = paiseToInput(state.budgets[cat] ?? 0)
    }
    setInputs(next)
  }, [state.budgets])

  const handleSave = (e: FormEvent) => {
    e.preventDefault()
    setNotice(null)
    const nextLimits: Record<string, number> = {}
    for (const cat of DEMO_EXPENSE_CATEGORIES) {
      const minor = parseRupeesToPaise(inputs[cat] || '0')
      if (minor === null) {
        setNotice({ kind: 'error', text: `Enter a valid rupee amount for ${cat}.` })
        return
      }
      nextLimits[cat] = minor
    }
    updateAllBudgets(nextLimits)
    setNotice({ kind: 'success', text: 'Category budgets saved and persisted.' })
  }

  const applyRecommended = () => {
    const next: Record<string, string> = {}
    const nextMinor: Record<string, number> = {}
    for (const rec of budgetPlan.recommendations) {
      next[rec.category] = paiseToInput(rec.recommendedMinor)
      nextMinor[rec.category] = rec.recommendedMinor
    }
    setInputs(next)
    updateAllBudgets(nextMinor)
    setNotice({ kind: 'success', text: 'Applied smart budget recommendations based on your 90-day history.' })
  }

  return (
    <PageMotion>
      <PageHeader
        title="Smart Budget Planner"
        subtitle="Daily, weekly, and monthly limits calculated from your spendable balance, essentials, and goal targets."
        actions={
          <button type="button" onClick={applyRecommended} className="btn-accent text-xs py-2">
            <Sparkles className="w-3.5 h-3.5" /> Apply Smart Recommendations
          </button>
        }
      />

      {notice && (
        <div className="mb-5">
          <AlertBanner kind={notice.kind} message={notice.text} onDismiss={() => setNotice(null)} />
        </div>
      )}

      {budgetPlan.overspentCategories.length > 0 && (
        <div className="mb-5">
          <AlertBanner
            kind="warning"
            title="Overspending Notification"
            message={`You exceeded your monthly limit in: ${budgetPlan.overspentCategories.join(', ')}.`}
          />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Daily Budget"
          value={formatMoney(budgetPlan.dailyLimitMinor)}
          hint={`${budgetPlan.daysToAllowance} days until ${state.profile.nextAllowanceDate}`}
          icon={<Wallet className="w-5 h-5" />}
          tone="emerald"
        />
        <StatCard
          label="Weekly Budget"
          value={formatMoney(budgetPlan.weeklyLimitMinor)}
          hint="Capped by spendable balance"
          icon={<Calendar className="w-5 h-5" />}
          tone="navy"
        />
        <StatCard
          label="Recommended Monthly Spend"
          value={formatMoney(budgetPlan.monthlyLimitMinor)}
          hint="After goal savings pace"
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone="purple"
        />
        <StatCard
          label="Current Month Spent"
          value={formatMoney(snapshot.currentMonthExpensesMinor)}
          hint={`Spendable left: ${formatMoney(snapshot.spendableBalanceMinor)}`}
          icon={<AlertTriangle className="w-5 h-5" />}
          tone="amber"
        />
      </div>

      <form onSubmit={handleSave} className="card-surface p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              Category Limits & Live Utilization
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Edit any category limit below and save to persist.
            </p>
          </div>
          <button type="submit" className="btn-primary text-xs py-2">
            Save Budget Limits
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {budgetPlan.recommendations.map((item) => (
            <div
              key={item.category}
              className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`budget-${item.category}`}
                  className="font-semibold text-sm text-slate-900 dark:text-white"
                >
                  {item.category}
                </label>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    item.overspent ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {item.utilizationPercent}% used
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Cap ₹</span>
                <input
                  id={`budget-${item.category}`}
                  type="text"
                  inputMode="decimal"
                  value={inputs[item.category] ?? ''}
                  onChange={(e) =>
                    setInputs((prev) => ({ ...prev, [item.category]: e.target.value }))
                  }
                  className="input-field py-1.5 text-xs tabular-nums flex-1"
                />
              </div>

              <div className="h-2 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${item.overspent ? 'bg-rose-500' : 'bg-emerald-500'}`}
                  style={{ width: `${Math.min(100, item.utilizationPercent)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Spent: {formatMoney(item.spentMinor)}</span>
                <span>Rec: {formatMoney(item.recommendedMinor)}</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.reason}</p>
            </div>
          ))}
        </div>
      </form>
    </PageMotion>
  )
}
