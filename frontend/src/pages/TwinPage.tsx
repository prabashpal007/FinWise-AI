import { useMemo, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Activity, AlertTriangle } from 'lucide-react'
import { useFinWise } from '../store/FinWiseContext'
import { ESSENTIAL_CATEGORIES } from '../types/domain'
import {
  runDigitalTwinSimulation,
  type TwinPresetId,
} from '../lib/simulation/engines'
import { formatMoney } from '../utils/money'
import { PageHeader, PageMotion } from '../components/ui'

const PRESETS: { id: TwinPresetId; label: string }[] = [
  { id: 'current', label: 'Current Spending Habits' },
  { id: 'reduced_spending', label: 'Reduced Spending (-25%)' },
  { id: 'increased_savings', label: 'Increased Savings (+₹300/mo)' },
  { id: 'large_purchase', label: 'Large Upcoming Purchase (₹1,500)' },
  { id: 'custom', label: 'Custom Financial Strategy' },
]

export function TwinPage() {
  const { state, snapshot } = useFinWise()

  const discretionary90d = Object.entries(snapshot.categoryTotals90d).reduce(
    (acc, [cat, val]) => (ESSENTIAL_CATEGORIES.has(cat.toLowerCase()) ? acc : acc + val),
    0,
  )
  const baselineDailySpend = Math.max(
    15,
    Math.round(discretionary90d / 100 / 90),
  )

  const [preset, setPreset] = useState<TwinPresetId>('current')
  const [horizonDays, setHorizonDays] = useState<7 | 30 | 90 | 180>(30)
  const [monthlyAllowanceRs, setMonthlyAllowanceRs] = useState(
    Math.round(state.profile.monthlyAllowanceMinor / 100),
  )
  const [dailyExpRs, setDailyExpRs] = useState(baselineDailySpend)
  const [monthlyEssentialsRs, setMonthlyEssentialsRs] = useState(900)
  const [monthlySavingsRs, setMonthlySavingsRs] = useState(500)
  const [plannedPurchaseRs, setPlannedPurchaseRs] = useState(0)
  const [purchaseDay, setPurchaseDay] = useState(10)

  const applyPreset = (id: TwinPresetId) => {
    setPreset(id)
    if (id === 'current') {
      setDailyExpRs(baselineDailySpend)
      setMonthlySavingsRs(500)
      setPlannedPurchaseRs(0)
    } else if (id === 'reduced_spending') {
      setDailyExpRs(Math.max(10, Math.round(baselineDailySpend * 0.75)))
      setMonthlySavingsRs(650)
      setPlannedPurchaseRs(0)
    } else if (id === 'increased_savings') {
      setDailyExpRs(Math.max(10, baselineDailySpend - 10))
      setMonthlySavingsRs(800)
      setPlannedPurchaseRs(0)
    } else if (id === 'large_purchase') {
      setDailyExpRs(baselineDailySpend)
      setMonthlySavingsRs(400)
      setPlannedPurchaseRs(1500)
      setPurchaseDay(Math.min(horizonDays, 7))
    }
  }

  const output = useMemo(
    () =>
      runDigitalTwinSimulation(snapshot.spendableBalanceMinor, {
        horizonDays,
        monthlyAllowanceMinor: monthlyAllowanceRs * 100,
        dailyExpenditureMinor: dailyExpRs * 100,
        monthlyEssentialMinor: monthlyEssentialsRs * 100,
        monthlySavingsMinor: monthlySavingsRs * 100,
        plannedPurchaseMinor: plannedPurchaseRs * 100,
        plannedPurchaseDay: Math.min(horizonDays, Math.max(1, purchaseDay)),
      }),
    [
      snapshot.spendableBalanceMinor,
      horizonDays,
      monthlyAllowanceRs,
      dailyExpRs,
      monthlyEssentialsRs,
      monthlySavingsRs,
      plannedPurchaseRs,
      purchaseDay,
    ],
  )

  const chartData = output.points.map((p) => ({
    label: p.label,
    Baseline: Number((p.baselineBalanceMinor / 100).toFixed(2)),
    Projected: Number((p.projectedBalanceMinor / 100).toFixed(2)),
    Savings: Number((p.projectedSavingsMinor / 100).toFixed(2)),
  }))

  return (
    <PageMotion>
      <PageHeader
        title="Financial Digital Twin"
        subtitle="Mathematical simulation of your spendable balance, new savings, and shortfall risk over 7–180 days."
        actions={
          <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/20">
            Simulation Engine
          </span>
        }
      />

      <div className="flex flex-wrap gap-2 mb-6">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => applyPreset(p.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
              preset === p.id
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 card-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-500" />
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              Adjustable Parameters
            </h2>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">
              Simulation Horizon
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {([7, 30, 90, 180] as const).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorizonDays(h)}
                  className={`py-2 rounded-lg text-xs font-semibold border ${
                    horizonDays === h
                      ? 'bg-violet-600 border-violet-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {h}D
                </button>
              ))}
            </div>
          </div>

          {[
            {
              label: `Monthly Allowance: ₹${monthlyAllowanceRs}`,
              val: monthlyAllowanceRs,
              set: setMonthlyAllowanceRs,
              min: 500,
              max: 10000,
              step: 100,
            },
            {
              label: `Daily Expenditure: ₹${dailyExpRs}/day`,
              val: dailyExpRs,
              set: setDailyExpRs,
              min: 0,
              max: 300,
              step: 5,
            },
            {
              label: `Monthly Essentials: ₹${monthlyEssentialsRs}`,
              val: monthlyEssentialsRs,
              set: setMonthlyEssentialsRs,
              min: 0,
              max: 5000,
              step: 50,
            },
            {
              label: `Savings Contribution: ₹${monthlySavingsRs}/mo`,
              val: monthlySavingsRs,
              set: setMonthlySavingsRs,
              min: 0,
              max: 5000,
              step: 50,
            },
            {
              label: `Planned Purchase: ₹${plannedPurchaseRs}`,
              val: plannedPurchaseRs,
              set: setPlannedPurchaseRs,
              min: 0,
              max: 10000,
              step: 100,
            },
          ].map((ctrl) => (
            <div key={ctrl.label}>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                {ctrl.label}
              </label>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                step={ctrl.step}
                value={ctrl.val}
                onChange={(e) => {
                  setPreset('custom')
                  ctrl.set(Number(e.target.value))
                }}
                className="w-full accent-emerald-500"
              />
            </div>
          ))}

          {plannedPurchaseRs > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Purchase On Day ({Math.min(horizonDays, purchaseDay)})
              </label>
              <input
                type="range"
                min={1}
                max={horizonDays}
                value={Math.min(horizonDays, purchaseDay)}
                onChange={(e) => setPurchaseDay(Number(e.target.value))}
                className="w-full accent-violet-500"
              />
            </div>
          )}
        </div>

        <div className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="card-surface p-4">
              <p className="text-xs text-slate-500">Projected Balance (Day {horizonDays})</p>
              <p
                className={`text-xl font-bold tabular-nums mt-1 ${
                  output.endingBalanceMinor >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-500'
                }`}
              >
                {formatMoney(output.endingBalanceMinor)}
              </p>
            </div>
            <div className="card-surface p-4">
              <p className="text-xs text-slate-500">Projected New Savings</p>
              <p className="text-xl font-bold tabular-nums mt-1 text-violet-600 dark:text-violet-400">
                {formatMoney(output.totalNewSavingsMinor)}
              </p>
            </div>
            <div className="card-surface p-4">
              <p className="text-xs text-slate-500">Potential Shortfall</p>
              <p
                className={`text-xl font-bold tabular-nums mt-1 ${
                  output.peakShortfallMinor > 0 ? 'text-rose-500' : 'text-slate-900 dark:text-white'
                }`}
              >
                {formatMoney(output.peakShortfallMinor)}
              </p>
            </div>
          </div>

          {output.firstShortfallDay !== null && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Simulated balance dips below ₹0 on <strong>Day {output.firstShortfallDay}</strong>.
                Reduce daily expenditure or delay your planned purchase.
              </span>
            </div>
          )}

          <div className="card-surface p-5">
            <h3 className="font-semibold text-base text-slate-900 dark:text-white mb-4">
              {horizonDays}-Day Trajectory Comparison (Simulation)
            </h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#64748b" />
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
                  <Legend />
                  <Line type="monotone" dataKey="Baseline" stroke="#64748b" dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="Projected" stroke="#10b981" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="Savings" stroke="#8b5cf6" strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <ul className="card-surface p-4 text-xs text-slate-500 dark:text-slate-400 list-disc pl-8 space-y-1">
            {output.assumptions.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      </div>
    </PageMotion>
  )
}
