import { useState, type FormEvent } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CheckCircle2, Lightbulb, ShieldAlert, ShoppingBag } from 'lucide-react'
import { useFinWise } from '../store/FinWiseContext'
import { analyzePurchase, type PurchaseAnalysis } from '../lib/finance/math'
import { formatMoney, parseRupeesToPaise } from '../utils/money'
import { AlertBanner, PageHeader, PageMotion } from '../components/ui'

export function PurchaseAdvisorPage() {
  const { today, state, snapshot, goalsComputed } = useFinWise()
  const [productName, setProductName] = useState('Wireless Headphones')
  const [priceInput, setPriceInput] = useState('800')
  const [needType, setNeedType] = useState<'need' | 'want' | 'uncertain'>('want')
  const [error, setError] = useState<string | null>(null)
  const [analysis, setAnalysis] = useState<PurchaseAnalysis>(() =>
    analyzePurchase('Wireless Headphones', 80000, 'want', snapshot, goalsComputed, state.profile, today),
  )

  const handleAnalyze = (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const priceMinor = parseRupeesToPaise(priceInput)
    if (!priceMinor || priceMinor <= 0) {
      setError('Enter a valid positive rupee price.')
      return
    }
    setAnalysis(
      analyzePurchase(
        productName.trim() || 'Item',
        priceMinor,
        needType,
        snapshot,
        goalsComputed,
        state.profile,
        today,
      ),
    )
  }

  const comparisonData = [
    {
      metric: 'Available Funds',
      Before: Number((analysis.availableBeforeMinor / 100).toFixed(2)),
      After: Number((analysis.availableAfterMinor / 100).toFixed(2)),
    },
    {
      metric: 'Spendable Balance',
      Before: Number((analysis.spendableBeforeMinor / 100).toFixed(2)),
      After: Number((analysis.spendableAfterMinor / 100).toFixed(2)),
    },
    {
      metric: 'Reserved Goals',
      Before: Number((snapshot.allocatedSavingsMinor / 100).toFixed(2)),
      After: Number((Math.max(0, snapshot.allocatedSavingsMinor - analysis.goalImpactMinor) / 100).toFixed(2)),
    },
  ]

  return (
    <PageMotion>
      <PageHeader
        title="Smart Purchase Advisor"
        subtitle="Test whether an upcoming purchase fits your spendable balance, upcoming essentials, and savings goals."
      />

      {error && (
        <div className="mb-5">
          <AlertBanner kind="error" message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleAnalyze} className="lg:col-span-5 card-surface p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-violet-500" />
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              Evaluate a Purchase
            </h2>
          </div>

          <div>
            <label htmlFor="pa-name" className="block text-xs font-medium text-slate-500 mb-1">
              Product Name
            </label>
            <input
              id="pa-name"
              type="text"
              required
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g., Wireless Headphones"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pa-price" className="block text-xs font-medium text-slate-500 mb-1">
                Price (₹)
              </label>
              <input
                id="pa-price"
                type="text"
                inputMode="decimal"
                required
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                className="input-field tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="pa-need" className="block text-xs font-medium text-slate-500 mb-1">
                Classification
              </label>
              <select
                id="pa-need"
                value={needType}
                onChange={(e) => setNeedType(e.target.value as 'need' | 'want' | 'uncertain')}
                className="input-field"
              >
                <option value="need">Need</option>
                <option value="want">Want</option>
                <option value="uncertain">Uncertain</option>
              </select>
            </div>
          </div>

          <button type="submit" className="w-full btn-accent">
            Analyze Before Buying
          </button>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              Current Spendable Context
            </p>
            <p className="text-slate-500">
              Spendable: <strong>{formatMoney(snapshot.spendableBalanceMinor)}</strong> · Reserved
              goals: <strong>{formatMoney(snapshot.allocatedSavingsMinor)}</strong>
            </p>
          </div>
        </form>

        <div className="lg:col-span-7 space-y-6">
          <div
            className={`card-surface p-5 border-l-4 space-y-4 ${
              analysis.fitsBudget ? 'border-l-emerald-500' : 'border-l-amber-500'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {analysis.fitsBudget ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-amber-500" />
                )}
                <h2 className="font-bold text-lg text-slate-900 dark:text-white">
                  {analysis.productName}:{' '}
                  {analysis.fitsBudget ? 'Fits Your Budget' : 'Strains Your Plan'}
                </h2>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-700 dark:text-violet-300">
                Uses {analysis.percentOfAvailable}% of available funds
              </span>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {analysis.recommendation}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60">
                <p className="text-slate-500">Remaining Spendable</p>
                <p
                  className={`text-sm font-bold tabular-nums mt-0.5 ${
                    analysis.spendableAfterMinor >= 0 ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {formatMoney(analysis.spendableAfterMinor)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60">
                <p className="text-slate-500">Upcoming Essentials</p>
                <p className="text-sm font-bold tabular-nums mt-0.5">
                  {formatMoney(analysis.upcomingEssentialsMinor)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60">
                <p className="text-slate-500">Goal Impact</p>
                <p className="text-sm font-bold tabular-nums mt-0.5 text-violet-500">
                  {formatMoney(analysis.goalImpactMinor)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60">
                <p className="text-slate-500">Next Allowance</p>
                <p className="text-sm font-bold tabular-nums mt-0.5">
                  {analysis.daysUntilAllowance} days
                </p>
              </div>
            </div>
          </div>

          <div className="card-surface p-5 space-y-4">
            <h3 className="font-semibold text-base text-slate-900 dark:text-white">
              Before vs. After Purchase Comparison (₹)
            </h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="metric" tick={{ fontSize: 11 }} stroke="#64748b" />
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
                  <Bar dataKey="Before" fill="#10b981" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="After" fill="#8b5cf6" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card-surface p-5 space-y-2.5">
            <h3 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-amber-500" />
              Smart Savings Alternatives
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-5">
              {analysis.alternatives.map((alt, i) => (
                <li key={i}>{alt}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </PageMotion>
  )
}
