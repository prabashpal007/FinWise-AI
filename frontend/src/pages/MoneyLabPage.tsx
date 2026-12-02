import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AlertTriangle, FlaskConical, LineChart as LineIcon } from 'lucide-react'
import { useFinWise } from '../store/FinWiseContext'
import {
  runMoneyLabCalculator,
  type LabCalculatorMode,
} from '../lib/simulation/engines'
import { formatMoney } from '../utils/money'
import { PageHeader, PageMotion } from '../components/ui'

const CALCULATORS: { id: LabCalculatorMode; label: string }[] = [
  { id: 'compound_interest', label: 'Compound Interest' },
  { id: 'simple_interest', label: 'Simple Interest' },
  { id: 'inflation', label: 'Inflation Impact' },
  { id: 'monthly_savings', label: 'Monthly Savings' },
  { id: 'emergency_fund', label: 'Emergency Fund Planning' },
  { id: 'fictional_investment', label: 'Fictional Investment Scenario' },
]

export function MoneyLabPage() {
  const { insights } = useFinWise()
  const [mode, setMode] = useState<LabCalculatorMode>('compound_interest')
  const [principalRs, setPrincipalRs] = useState(1000)
  const [monthlyRs, setMonthlyRs] = useState(200)
  const [rate, setRate] = useState(10)
  const [years, setYears] = useState(5)

  const result = useMemo(
    () =>
      runMoneyLabCalculator({
        mode,
        principalMinor: principalRs * 100,
        monthlyMinor: monthlyRs * 100,
        annualRatePercent: rate,
        years,
      }),
    [mode, principalRs, monthlyRs, rate, years],
  )

  return (
    <PageMotion>
      <PageHeader
        title="Virtual Money Lab & Statistical Insights"
        subtitle="Explore interactive calculators using virtual money only, plus rule-based spending forecasts."
        actions={
          <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-violet-500/15 text-violet-700 dark:text-violet-300">
            Virtual Money Only
          </span>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-5 card-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-violet-500" />
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              Virtual Financial Simulator
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {CALCULATORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setMode(c.id)}
                className={`px-3 py-2 rounded-xl text-xs font-medium text-left border transition ${
                  mode === c.id
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <label htmlFor="lab-p" className="block text-xs font-medium text-slate-500 mb-1">
                Starting Virtual Amount: ₹{principalRs.toLocaleString('en-IN')}
              </label>
              <input
                id="lab-p"
                type="range"
                min={100}
                max={25000}
                step={100}
                value={principalRs}
                onChange={(e) => setPrincipalRs(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>

            {mode !== 'inflation' && (
              <div>
                <label htmlFor="lab-m" className="block text-xs font-medium text-slate-500 mb-1">
                  Monthly Virtual Deposit: ₹{monthlyRs.toLocaleString('en-IN')}
                </label>
                <input
                  id="lab-m"
                  type="range"
                  min={0}
                  max={5000}
                  step={50}
                  value={monthlyRs}
                  onChange={(e) => setMonthlyRs(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>
            )}

            {mode !== 'monthly_savings' && mode !== 'emergency_fund' && (
              <div>
                <label htmlFor="lab-r" className="block text-xs font-medium text-slate-500 mb-1">
                  Annual Virtual Rate: {rate}%
                </label>
                <input
                  id="lab-r"
                  type="range"
                  min={0}
                  max={25}
                  step={1}
                  value={rate}
                  onChange={(e) => setRate(Number(e.target.value))}
                  className="w-full accent-violet-500"
                />
              </div>
            )}

            <div>
              <label htmlFor="lab-y" className="block text-xs font-medium text-slate-500 mb-1">
                Time Horizon: {years} year{years === 1 ? '' : 's'}
              </label>
              <input
                id="lab-y"
                type="range"
                min={1}
                max={20}
                step={1}
                value={years}
                onChange={(e) => setYears(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 card-surface p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950/60">
              <p className="text-xs text-slate-500">Virtual Outcome</p>
              <p className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatMoney(result.endingMinor)}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950/60">
              <p className="text-xs text-slate-500">Total Contributed</p>
              <p className="text-xl font-bold tabular-nums">
                {formatMoney(result.totalContributedMinor)}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950/60">
              <p className="text-xs text-slate-500">Simulated Difference</p>
              <p
                className={`text-xl font-bold tabular-nums ${
                  result.netChangeMinor >= 0 ? 'text-violet-500' : 'text-amber-500'
                }`}
              >
                {result.netChangeMinor >= 0 ? '+' : ''}
                {formatMoney(result.netChangeMinor)}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 bg-violet-500/10 border border-violet-500/20 rounded-xl p-3">
            {result.explanation}
          </p>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={result.yearlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} stroke="#64748b" />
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
                  dataKey="principal"
                  name="Contributed (₹)"
                  stroke="#64748b"
                  fill="#64748b"
                  fillOpacity={0.12}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  name="Simulated Value (₹)"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.25}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Deterministic Statistical Insights Layer (transparently labeled as simulation, no fake ML accuracy) */}
      <div className="card-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <LineIcon className="w-5 h-5 text-emerald-500" />
            <div>
              <h2 className="font-semibold text-base text-slate-900 dark:text-white">
                Statistical Spending Forecast & Anomaly Check
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Computed via {insights.forecast.methodLabel} — ready for future trained ML swap-in
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950/60">
            <p className="text-xs text-slate-500">90-Day Daily Expense Average</p>
            <p className="text-lg font-bold tabular-nums mt-1">
              {formatMoney(insights.forecast.dailyAverageMinor)}/day
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950/60">
            <p className="text-xs text-slate-500">Projected 7-Day Spend</p>
            <p className="text-lg font-bold tabular-nums mt-1 text-emerald-500">
              {formatMoney(insights.forecast.projected7DayMinor)}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950/60">
            <p className="text-xs text-slate-500">Projected 30-Day Spend</p>
            <p className="text-lg font-bold tabular-nums mt-1 text-violet-500">
              {formatMoney(insights.forecast.projected30DayMinor)}
            </p>
          </div>
        </div>

        {insights.unusualExpenses.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Unusual Expense Flags ({insights.unusualExpenses.length})
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {insights.unusualExpenses.map((item) => (
                <div
                  key={item.transactionId}
                  className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {item.category} · {formatMoney(item.amountMinor)} ({item.occurredOn})
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 mt-0.5">{item.reason}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </PageMotion>
  )
}
