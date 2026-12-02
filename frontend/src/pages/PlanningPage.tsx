import { useEffect, useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Calendar,
  CheckCircle2,
  PiggyBank,
  Plus,
  ShoppingBag,
  Trash2,
  Wallet,
} from 'lucide-react'
import { api } from '../services/api'
import { formatMoney, offsetDateISO, paiseToInput, parseRupeesToPaise, todayISO } from '../utils/money'
import {
  AlertBanner,
  LoadingPanel,
  PageHeader,
  PageMotion,
  StatCard,
} from '../components/ui'
import type { Priority, PurchaseAdvice } from '../types/api'

export function PlanningPage() {
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null)

  // Allowance form
  const [allowanceAmt, setAllowanceAmt] = useState('')
  const [allowanceFreq, setAllowanceFreq] = useState<'weekly' | 'monthly'>('weekly')
  const [allowanceDate, setAllowanceDate] = useState(offsetDateISO(7))

  // Budget caps
  const [capInputs, setCapInputs] = useState<Record<string, string>>({})

  // New goal form
  const [goalName, setGoalName] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [goalDate, setGoalDate] = useState(offsetDateISO(45))
  const [goalPriority, setGoalPriority] = useState<Priority>('high')
  const [allocateInputs, setAllocateInputs] = useState<Record<string, string>>({})

  // Purchase advisor
  const [itemName, setItemName] = useState('')
  const [itemPrice, setItemPrice] = useState('')
  const [itemNeed, setItemNeed] = useState<'need' | 'want' | 'uncertain'>('want')
  const [advice, setAdvice] = useState<PurchaseAdvice | null>(null)

  const { data: allowance } = useQuery({ queryKey: ['allowance'], queryFn: api.getAllowance })
  const { data: budgetPlan, isLoading: loadingBudgets } = useQuery({
    queryKey: ['budgets'],
    queryFn: api.getBudgets,
  })
  const { data: goals = [], isLoading: loadingGoals } = useQuery({
    queryKey: ['savings'],
    queryFn: api.getSavingsGoals,
  })

  useEffect(() => {
    if (allowance) {
      setAllowanceAmt(paiseToInput(allowance.amount_minor))
      setAllowanceFreq(allowance.frequency)
      setAllowanceDate(allowance.next_date)
    }
  }, [allowance])

  useEffect(() => {
    if (budgetPlan?.limits) {
      const next: Record<string, string> = {}
      for (const [k, v] of Object.entries(budgetPlan.limits)) {
        next[k] = paiseToInput(v)
      }
      setCapInputs(next)
    }
  }, [budgetPlan])

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['allowance'] })
    void queryClient.invalidateQueries({ queryKey: ['budgets'] })
    void queryClient.invalidateQueries({ queryKey: ['savings'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const handleSaveAllowance = async (e: FormEvent) => {
    e.preventDefault()
    const minor = parseRupeesToPaise(allowanceAmt)
    if (minor === null) {
      setNotice({ kind: 'error', text: 'Enter a valid allowance amount.' })
      return
    }
    try {
      await api.saveAllowance({
        amount_minor: minor,
        frequency: allowanceFreq,
        next_date: allowanceDate,
      })
      refresh()
      setNotice({ kind: 'success', text: 'Allowance schedule saved.' })
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to update allowance.',
      })
    }
  }

  const handleSaveBudgets = async (e: FormEvent) => {
    e.preventDefault()
    const limits: Record<string, number> = {}
    for (const [cat, val] of Object.entries(capInputs)) {
      const minor = parseRupeesToPaise(val || '0')
      if (minor === null) {
        setNotice({ kind: 'error', text: `Invalid limit for ${cat}.` })
        return
      }
      limits[cat] = minor
    }
    try {
      await api.saveBudgets(limits)
      refresh()
      setNotice({ kind: 'success', text: 'Category budget caps updated.' })
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to save budget caps.',
      })
    }
  }

  const handleCreateGoal = async (e: FormEvent) => {
    e.preventDefault()
    const targetMinor = parseRupeesToPaise(goalTarget)
    if (!targetMinor || targetMinor <= 0) {
      setNotice({ kind: 'error', text: 'Enter a positive target amount.' })
      return
    }
    try {
      await api.createSavingsGoal({
        name: goalName.trim(),
        target_minor: targetMinor,
        target_date: goalDate,
        priority: goalPriority,
        icon: 'target',
      })
      setGoalName('')
      setGoalTarget('')
      refresh()
      setNotice({ kind: 'success', text: 'Savings goal created.' })
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Could not create goal.',
      })
    }
  }

  const handleAllocate = async (goalId: string) => {
    const raw = allocateInputs[goalId] ?? ''
    const minor = parseRupeesToPaise(raw)
    if (!minor || minor <= 0) {
      setNotice({ kind: 'error', text: 'Enter a positive rupee amount to reserve.' })
      return
    }
    try {
      await api.allocateToGoal(goalId, minor)
      setAllocateInputs((prev) => ({ ...prev, [goalId]: '' }))
      refresh()
      setNotice({ kind: 'success', text: 'Reserved funds toward your goal.' })
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Allocation exceeds available funds or goal target.',
      })
    }
  }

  const handleReleaseGoal = async (goalId: string) => {
    try {
      await api.deleteSavingsGoal(goalId)
      refresh()
      setNotice({ kind: 'info', text: 'Goal removed and any reserved money released.' })
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Could not release goal.',
      })
    }
  }

  const handleEvaluatePurchase = async (e: FormEvent) => {
    e.preventDefault()
    const priceMinor = parseRupeesToPaise(itemPrice)
    if (!priceMinor || priceMinor <= 0) {
      setNotice({ kind: 'error', text: 'Enter a valid item price.' })
      return
    }
    try {
      const res = await api.evaluatePurchase({
        name: itemName.trim(),
        price_minor: priceMinor,
        need: itemNeed,
      })
      setAdvice(res)
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Purchase check failed.',
      })
    }
  }

  if (loadingBudgets || loadingGoals) {
    return <LoadingPanel label="Loading allowance, budgets, and savings goals..." />
  }

  return (
    <PageMotion>
      <PageHeader
        title="Budgets, Goals & Purchase Advisor"
        subtitle="Plan allowance cycles, cap category spending within spendable funds, and test purchases before buying."
      />

      {notice && (
        <div className="mb-5">
          <AlertBanner
            kind={notice.kind}
            message={notice.text}
            onDismiss={() => setNotice(null)}
          />
        </div>
      )}

      {budgetPlan && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard
              label="Safe Daily Spend"
              value={formatMoney(budgetPlan.daily_minor)}
              hint={`Across ${budgetPlan.days}-day window`}
              icon={<Wallet className="w-5 h-5" />}
              tone="emerald"
            />
            <StatCard
              label="Weekly Budget"
              value={formatMoney(budgetPlan.weekly_minor)}
              hint={`Monthly eq: ${formatMoney(budgetPlan.monthly_minor)}`}
              icon={<Calendar className="w-5 h-5" />}
              tone="navy"
            />
            <StatCard
              label="Goal Savings Pace"
              value={formatMoney(budgetPlan.savings_minor)}
              hint="Targeted savings for window"
              icon={<PiggyBank className="w-5 h-5" />}
              tone="purple"
            />
            <StatCard
              label="Essential Reserve"
              value={formatMoney(budgetPlan.essential_minor)}
              hint="Food, transport, education"
              icon={<CheckCircle2 className="w-5 h-5" />}
              tone="amber"
            />
          </div>

          {budgetPlan.warnings.length > 0 && (
            <div className="mb-6 space-y-2">
              {budgetPlan.warnings.map((w, i) => (
                <AlertBanner key={i} kind="warning" message={w} />
              ))}
            </div>
          )}
        </>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <form onSubmit={handleSaveAllowance} className="lg:col-span-5 card-surface p-5 space-y-4">
          <h2 className="font-semibold text-base text-slate-900 dark:text-white">
            Allowance Schedule
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sets your planning horizon until the next pocket money date.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Expected Amount (₹)
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={allowanceAmt}
                onChange={(e) => setAllowanceAmt(e.target.value)}
                placeholder="500"
                className="input-field tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Frequency
              </label>
              <select
                value={allowanceFreq}
                onChange={(e) => setAllowanceFreq(e.target.value as 'weekly' | 'monthly')}
                className="input-field"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Next Expected Date
            </label>
            <input
              type="date"
              required
              value={allowanceDate}
              onChange={(e) => setAllowanceDate(e.target.value)}
              className="input-field"
            />
          </div>
          <button type="submit" className="w-full btn-primary">
            Save Allowance Plan
          </button>
        </form>

        <form onSubmit={handleEvaluatePurchase} className="lg:col-span-7 card-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-violet-500" />
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              Should I Buy This? (Purchase Advisor)
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="Item name (e.g., Headphones)"
              className="input-field"
            />
            <input
              type="text"
              inputMode="decimal"
              required
              value={itemPrice}
              onChange={(e) => setItemPrice(e.target.value)}
              placeholder="Price in ₹"
              className="input-field tabular-nums"
            />
            <select
              value={itemNeed}
              onChange={(e) => setItemNeed(e.target.value as 'need' | 'want' | 'uncertain')}
              className="input-field"
            >
              <option value="need">Need</option>
              <option value="want">Want</option>
              <option value="uncertain">Not sure</option>
            </select>
          </div>
          <button type="submit" className="btn-accent">
            Check Affordability
          </button>

          {advice && (
            <div
              className={`rounded-xl border p-4 space-y-2 text-sm ${
                advice.affordable
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200'
              }`}
            >
              <div className="flex items-center justify-between font-semibold">
                <span>
                  {advice.name}: {advice.affordable ? 'Fits your plan' : 'Strains your plan'}
                </span>
                <span className="tabular-nums">
                  Left after purchase: {formatMoney(advice.remaining_minor)}
                </span>
              </div>
              <p>{advice.advice}</p>
              <p className="text-xs opacity-80">
                Goal impact: {formatMoney(advice.goal_impact_minor)} · Essentials reserve:{' '}
                {formatMoney(advice.essential_minor)} · {advice.days_to_allowance} days to next allowance
              </p>
            </div>
          )}
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSaveBudgets} className="lg:col-span-5 card-surface p-5 space-y-4">
          <h2 className="font-semibold text-base text-slate-900 dark:text-white">
            Category Budget Caps (₹)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Caps cannot exceed your spendable balance after goal savings.
          </p>
          <div className="grid grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
            {Object.entries(capInputs).map(([cat, val]) => (
              <div key={cat}>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                  {cat}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={val}
                  onChange={(e) => setCapInputs((prev) => ({ ...prev, [cat]: e.target.value }))}
                  className="input-field py-1.5 text-xs tabular-nums"
                />
              </div>
            ))}
          </div>
          <button type="submit" className="w-full btn-secondary">
            Save Category Caps
          </button>
        </form>

        <div className="lg:col-span-7 card-surface p-5 space-y-5">
          <h2 className="font-semibold text-base text-slate-900 dark:text-white">
            Savings Goals & Reserve Allocations
          </h2>

          <form onSubmit={handleCreateGoal} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              type="text"
              required
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="Goal name"
              className="input-field py-2 text-xs"
            />
            <input
              type="text"
              inputMode="decimal"
              required
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              placeholder="Target ₹"
              className="input-field py-2 text-xs tabular-nums"
            />
            <input
              type="date"
              required
              min={todayISO()}
              value={goalDate}
              onChange={(e) => setGoalDate(e.target.value)}
              className="input-field py-2 text-xs"
            />
            <div className="flex gap-2">
              <select
                value={goalPriority}
                onChange={(e) => setGoalPriority(e.target.value as Priority)}
                className="input-field py-2 text-xs"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <button type="submit" className="btn-primary py-2 px-3 text-xs shrink-0">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>

          {goals.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No goals yet. Add a target above to start reserving pocket money safely.
            </p>
          ) : (
            <div className="space-y-3">
              {goals.map((g) => (
                <div
                  key={g.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-navy-950/60 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">
                        {g.name}
                      </span>
                      <span className="text-[11px] uppercase px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-700 dark:text-violet-300 font-medium">
                        {g.priority}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatMoney(g.allocated_minor)} / {formatMoney(g.target_minor)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleReleaseGoal(g.id)}
                        aria-label={`Release goal ${g.name}`}
                        className="p-1 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="h-2 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${Math.min(100, g.progress_percent)}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      Need {formatMoney(g.weekly_minor)}/wk · Target {g.target_date}
                      {g.estimated_completion ? ` · ETA ${g.estimated_completion}` : ''}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={allocateInputs[g.id] ?? ''}
                        onChange={(e) =>
                          setAllocateInputs((prev) => ({ ...prev, [g.id]: e.target.value }))
                        }
                        placeholder="Reserve ₹"
                        className="input-field py-1 px-2.5 text-xs w-24 tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => void handleAllocate(g.id)}
                        className="btn-primary py-1 px-3 text-xs"
                      >
                        Allocate
                      </button>
                    </div>
                  </div>
                  {g.alternative && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">{g.alternative}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageMotion>
  )
}
