import { useState, type FormEvent } from 'react'
import { CheckCircle2, Edit3, PiggyBank, Plus, Trash2 } from 'lucide-react'
import { useFinWise } from '../store/FinWiseContext'
import type { GoalPriority } from '../types/domain'
import { addDaysISO } from '../lib/finance/math'
import { formatMoney, paiseToInput, parseRupeesToPaise, todayISO } from '../utils/money'
import { AlertBanner, PageHeader, PageMotion, StatCard } from '../components/ui'

export function SavingsPage() {
  const {
    today,
    snapshot,
    goalsComputed,
    createGoal,
    editGoal,
    deleteGoal,
    allocateGoal,
  } = useFinWise()

  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  const [targetDate, setTargetDate] = useState(addDaysISO(today, 90))
  const [priority, setPriority] = useState<GoalPriority>('high')
  const [allocateInputs, setAllocateInputs] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setNotice(null)
    const targetMinor = parseRupeesToPaise(target)
    if (!targetMinor || targetMinor <= 0) {
      setNotice({ kind: 'error', text: 'Enter a valid positive target amount.' })
      return
    }
    if (editingId) {
      editGoal(editingId, {
        name: name.trim(),
        targetMinor,
        targetDate,
        priority,
      })
      setEditingId(null)
      setNotice({ kind: 'success', text: 'Savings goal updated.' })
    } else {
      createGoal({
        name: name.trim(),
        targetMinor,
        targetDate,
        priority,
        icon: 'target',
      })
      setNotice({ kind: 'success', text: 'New savings goal created.' })
    }
    setName('')
    setTarget('')
  }

  const handleAllocate = (id: string) => {
    setNotice(null)
    const minor = parseRupeesToPaise(allocateInputs[id] ?? '')
    if (!minor || minor <= 0) {
      setNotice({ kind: 'error', text: 'Enter a positive rupee amount to allocate.' })
      return
    }
    const res = allocateGoal(id, minor)
    if (!res.ok) {
      setNotice({ kind: 'error', text: res.error ?? 'Could not allocate savings.' })
      return
    }
    setAllocateInputs((prev) => ({ ...prev, [id]: '' }))
    setNotice({ kind: 'success', text: `Allocated ${formatMoney(minor)} toward your goal.` })
  }

  return (
    <PageMotion>
      <PageHeader
        title="Savings Goals"
        subtitle="Reserve funds toward goals without double-counting against your spendable balance."
      />

      {notice && (
        <div className="mb-5">
          <AlertBanner kind={notice.kind} message={notice.text} onDismiss={() => setNotice(null)} />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard
          label="Total Allocated Savings"
          value={formatMoney(snapshot.allocatedSavingsMinor)}
          hint="Safely locked across goals"
          icon={<PiggyBank className="w-5 h-5" />}
          tone="purple"
        />
        <StatCard
          label="Spendable Balance"
          value={formatMoney(snapshot.spendableBalanceMinor)}
          hint="Available to allocate"
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone="emerald"
        />
        <StatCard
          label="Active Goals"
          value={String(goalsComputed.length)}
          hint="Sorted by priority & date"
          icon={<Plus className="w-5 h-5" />}
          tone="navy"
        />
      </div>

      <form onSubmit={handleSubmit} className="card-surface p-5 mb-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-base text-slate-900 dark:text-white">
            {editingId ? 'Edit Savings Goal' : 'Create Savings Goal'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null)
                setName('')
                setTarget('')
              }}
              className="text-xs text-slate-500 hover:underline"
            >
              Cancel edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Goal name (e.g., Guitar)"
            className="input-field"
          />
          <input
            type="text"
            inputMode="decimal"
            required
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="Target ₹"
            className="input-field tabular-nums"
          />
          <input
            type="date"
            required
            min={todayISO()}
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="input-field"
          />
          <div className="flex gap-2">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as GoalPriority)}
              className="input-field"
            >
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <button type="submit" className="btn-primary shrink-0">
              {editingId ? 'Save' : 'Create'}
            </button>
          </div>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {goalsComputed.map((g) => (
          <div key={g.id} className="card-surface p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-700 dark:text-violet-300">
                    {g.priority} priority
                  </span>
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white mt-1">
                    {g.name}
                  </h3>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    aria-label={`Edit goal ${g.name}`}
                    onClick={() => {
                      setEditingId(g.id)
                      setName(g.name)
                      setTarget(paiseToInput(g.targetMinor))
                      setTargetDate(g.targetDate)
                      setPriority(g.priority)
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-500"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete goal ${g.name}`}
                    onClick={() => deleteGoal(g.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatMoney(g.allocatedMinor)} saved
                  </span>
                  <span className="tabular-nums text-slate-500">
                    Target {formatMoney(g.targetMinor)} ({g.progressPercent}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-violet-500"
                    style={{ width: `${g.progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-navy-950/60 p-3 rounded-xl">
                <div>
                  <p className="text-slate-500">Remaining</p>
                  <p className="font-semibold tabular-nums">{formatMoney(g.remainingMinor)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Need / Month</p>
                  <p className="font-semibold tabular-nums">{formatMoney(g.requiredMonthlyMinor)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Target Date</p>
                  <p className="font-semibold">{g.targetDate}</p>
                </div>
                <div>
                  <p className="text-slate-500">Est. Completion</p>
                  <p className="font-semibold">{g.estimatedCompletionDate ?? 'N/A'}</p>
                </div>
              </div>

              <p
                className={`text-xs ${
                  g.feasible
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {g.feasible ? 'Feasible: ' : 'Stretch goal: '}
                {g.advice}
              </p>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <input
                type="text"
                inputMode="decimal"
                value={allocateInputs[g.id] ?? ''}
                onChange={(e) =>
                  setAllocateInputs((prev) => ({ ...prev, [g.id]: e.target.value }))
                }
                placeholder="Allocate ₹"
                className="input-field py-1.5 text-xs tabular-nums flex-1"
              />
              <button
                type="button"
                onClick={() => handleAllocate(g.id)}
                className="btn-primary py-1.5 px-3 text-xs shrink-0"
              >
                Allocate
              </button>
            </div>
          </div>
        ))}
      </div>
    </PageMotion>
  )
}
