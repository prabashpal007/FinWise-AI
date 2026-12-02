import { useState, type FormEvent } from 'react'
import {
  Coins,
  Download,
  Edit3,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useFinWise } from '../store/FinWiseContext'
import { ruleCategorizeExpense } from '../lib/simulation/engines'
import { DEMO_EXPENSE_CATEGORIES, type DemoTransaction, type RecurringCycle, type TransactionKind } from '../types/domain'
import { formatMoney, paiseToInput, parseRupeesToPaise, todayISO } from '../utils/money'
import { AlertBanner, EmptyState, PageHeader, PageMotion } from '../components/ui'

export function TransactionsPage() {
  const {
    state,
    snapshot,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    recordPocketMoney,
  } = useFinWise()

  const [search, setSearch] = useState('')
  const [filterKind, setFilterKind] = useState<'' | TransactionKind>('')
  const [filterCategory, setFilterCategory] = useState('')

  const [editingId, setEditingId] = useState<string | null>(null)
  const [kind, setKind] = useState<TransactionKind>('expense')
  const [amountInput, setAmountInput] = useState('')
  const [category, setCategory] = useState<string>('School canteen')
  const [description, setDescription] = useState('')
  const [occurredOn, setOccurredOn] = useState(todayISO())
  const [recurring, setRecurring] = useState<RecurringCycle>('none')
  const [autoHint, setAutoHint] = useState<string | null>(null)

  const [pocketAmt, setPocketAmt] = useState('')
  const [pocketNote, setPocketNote] = useState('Extra pocket money')

  const [notice, setNotice] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null)

  const resetForm = () => {
    setEditingId(null)
    setKind('expense')
    setAmountInput('')
    setCategory('School canteen')
    setDescription('')
    setOccurredOn(todayISO())
    setRecurring('none')
    setAutoHint(null)
  }

  const handleAutoCategorize = () => {
    if (!description.trim()) return
    const res = ruleCategorizeExpense(description)
    setCategory(res.category)
    setAutoHint(`Suggested "${res.category}" (${res.ruleMatched}, rule-based)`)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setNotice(null)
    const minor = parseRupeesToPaise(amountInput)
    if (!minor || minor <= 0) {
      setNotice({ kind: 'error', text: 'Enter a valid positive rupee amount.' })
      return
    }
    const payload = {
      kind,
      amountMinor: minor,
      category: kind === 'income' ? 'Pocket Money' : category,
      description: description.trim(),
      occurredOn,
      recurring,
    }
    const result = editingId
      ? updateTransaction(editingId, payload)
      : addTransaction(payload)

    if (!result.ok) {
      setNotice({ kind: 'error', text: result.error ?? 'Could not save transaction.' })
      return
    }
    setNotice({
      kind: 'success',
      text: editingId ? 'Transaction updated.' : 'Transaction added and balances updated.',
    })
    resetForm()
  }

  const handleRecordPocketMoney = (e: FormEvent) => {
    e.preventDefault()
    const minor = parseRupeesToPaise(pocketAmt)
    if (!minor || minor <= 0) {
      setNotice({ kind: 'error', text: 'Enter a valid pocket money amount.' })
      return
    }
    recordPocketMoney(minor, pocketNote.trim() || 'Pocket money', todayISO())
    setPocketAmt('')
    setNotice({ kind: 'success', text: `Recorded ${formatMoney(minor)} pocket money.` })
  }

  const startEdit = (row: DemoTransaction) => {
    setEditingId(row.id)
    setKind(row.kind)
    setAmountInput(paiseToInput(row.amountMinor))
    setCategory(row.category)
    setDescription(row.description)
    setOccurredOn(row.occurredOn)
    setRecurring(row.recurring)
  }

  const handleExportCsv = () => {
    const header = 'date,kind,category,description,amount_minor\n'
    const rows = state.transactions
      .map(
        (t) =>
          `${t.occurredOn},${t.kind},"${t.category.replace(/"/g, '""')}","${t.description.replace(/"/g, '""')}",${t.amountMinor}`,
      )
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'finwise-demo-transactions.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const filtered = state.transactions.filter((t) => {
    if (filterKind && t.kind !== filterKind) return false
    if (filterCategory && t.category !== filterCategory) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      if (
        !t.description.toLowerCase().includes(q) &&
        !t.category.toLowerCase().includes(q)
      ) {
        return false
      }
    }
    return true
  })

  return (
    <PageMotion>
      <PageHeader
        title="Transactions & Pocket Money"
        subtitle={`Spendable balance: ${formatMoney(snapshot.spendableBalanceMinor)} · 90-day deterministic ledger persisted locally.`}
        actions={
          <button type="button" onClick={handleExportCsv} className="btn-secondary text-xs py-2">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        }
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <form onSubmit={handleSubmit} className="lg:col-span-7 card-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              {editingId ? 'Edit Transaction' : 'Add Transaction'}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-slate-500 hover:underline">
                Cancel edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-navy-950">
            {(['expense', 'income'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`py-2 rounded-lg text-xs font-semibold capitalize transition ${
                  kind === k
                    ? k === 'income'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-violet-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="tx-amount" className="block text-xs font-medium text-slate-500 mb-1">
                Amount (₹)
              </label>
              <input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="120.00"
                className="input-field tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="tx-date" className="block text-xs font-medium text-slate-500 mb-1">
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                required
                max={todayISO()}
                value={occurredOn}
                onChange={(e) => setOccurredOn(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label htmlFor="tx-desc" className="block text-xs font-medium text-slate-500 mb-1">
              Description
            </label>
            <div className="flex gap-2">
              <input
                id="tx-desc"
                type="text"
                maxLength={200}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., School canteen sandwich or bus pass"
                className="input-field flex-1"
              />
              {kind === 'expense' && (
                <button
                  type="button"
                  onClick={handleAutoCategorize}
                  className="btn-secondary px-3 text-xs shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 text-violet-500" /> Auto-Tag
                </button>
              )}
            </div>
            {autoHint && <p className="text-[11px] text-violet-500 mt-1">{autoHint}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {kind === 'expense' ? (
              <div>
                <label htmlFor="tx-cat" className="block text-xs font-medium text-slate-500 mb-1">
                  Category
                </label>
                <select
                  id="tx-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-field"
                >
                  {DEMO_EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Source</label>
                <input type="text" value="Pocket Money" disabled className="input-field opacity-70" />
              </div>
            )}
            <div>
              <label htmlFor="tx-rec" className="block text-xs font-medium text-slate-500 mb-1">
                Frequency
              </label>
              <select
                id="tx-rec"
                value={recurring}
                onChange={(e) => setRecurring(e.target.value as RecurringCycle)}
                className="input-field"
              >
                <option value="none">One-time</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <button type="submit" className="w-full btn-primary">
            <Plus className="w-4 h-4" />
            {editingId ? 'Update Transaction' : 'Save Transaction'}
          </button>
        </form>

        <form onSubmit={handleRecordPocketMoney} className="lg:col-span-5 card-surface p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Coins className="w-5 h-5 text-emerald-500" />
              <h2 className="font-semibold text-base text-slate-900 dark:text-white">
                Quick Record Pocket Money
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Received extra allowance, festival gift, or chore reward? Add it directly to your
              current month balance.
            </p>
            <div>
              <label htmlFor="pm-amt" className="block text-xs font-medium text-slate-500 mb-1">
                Amount Received (₹)
              </label>
              <input
                id="pm-amt"
                type="text"
                inputMode="decimal"
                required
                value={pocketAmt}
                onChange={(e) => setPocketAmt(e.target.value)}
                placeholder="500"
                className="input-field tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="pm-note" className="block text-xs font-medium text-slate-500 mb-1">
                Note
              </label>
              <input
                id="pm-note"
                type="text"
                value={pocketNote}
                onChange={(e) => setPocketNote(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
          <button type="submit" className="w-full btn-accent">
            <Plus className="w-4 h-4" /> Record Pocket Money
          </button>
        </form>
      </div>

      <div className="card-surface p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-semibold text-base text-slate-900 dark:text-white">
            90-Day Ledger History ({filtered.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes..."
                className="input-field pl-8 py-1.5 text-xs w-44"
              />
            </div>
            <select
              value={filterKind}
              onChange={(e) => setFilterKind(e.target.value as '' | TransactionKind)}
              className="input-field py-1.5 text-xs w-28"
            >
              <option value="">All kinds</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="input-field py-1.5 text-xs w-40"
            >
              <option value="">All categories</option>
              <option value="Pocket Money">Pocket Money</option>
              {DEMO_EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Search className="w-5 h-5" />}
            title="No matching transactions"
            description="Adjust your search filter or add a new transaction above."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 pr-3">Category</th>
                  <th className="py-2.5 pr-3">Description</th>
                  <th className="py-2.5 pr-3 text-right">Amount</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60">
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-navy-850/50">
                    <td className="py-3 pr-3 whitespace-nowrap text-xs text-slate-500">
                      {row.occurredOn}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-navy-850 text-slate-700 dark:text-slate-300">
                        {row.category}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-slate-800 dark:text-slate-200">
                      {row.description || <span className="text-slate-400 italic">No note</span>}
                    </td>
                    <td
                      className={`py-3 pr-3 text-right font-semibold tabular-nums whitespace-nowrap ${
                        row.kind === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {row.kind === 'income' ? '+' : '-'}
                      {formatMoney(row.amountMinor)}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startEdit(row)}
                        aria-label={`Edit ${row.description || row.category}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-500 hover:bg-emerald-500/10"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTransaction(row.id)}
                        aria-label={`Delete ${row.description || row.category}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 ml-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageMotion>
  )
}
