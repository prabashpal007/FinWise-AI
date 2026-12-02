import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Check,
  Download,
  Edit3,
  Mic,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react'
import { api, ApiError } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { formatMoney, paiseToInput, parseRupeesToPaise, todayISO } from '../utils/money'
import {
  AlertBanner,
  EmptyState,
  LoadingPanel,
  PageHeader,
  PageMotion,
} from '../components/ui'
import type {
  ExtractedTransactionPreview,
  RecurringCycle,
  TransactionKind,
  TransactionPayload,
  TransactionRecord,
} from '../types/api'

export function LedgerPage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()

  // Filters
  const [search, setSearch] = useState('')
  const [filterKind, setFilterKind] = useState<'' | TransactionKind>('')
  const [filterCategory, setFilterCategory] = useState('')
  const [offset, setOffset] = useState(0)

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [kind, setKind] = useState<TransactionKind>('expense')
  const [amountInput, setAmountInput] = useState('')
  const [category, setCategory] = useState('Food')
  const [description, setDescription] = useState('')
  const [occurredOn, setOccurredOn] = useState(todayISO())
  const [recurring, setRecurring] = useState<RecurringCycle>('none')
  const [pendingDuplicate, setPendingDuplicate] = useState<TransactionPayload | null>(null)
  const [classifyHint, setClassifyHint] = useState<string | null>(null)

  // Voice & NLP extraction state
  const [voiceText, setVoiceText] = useState('')
  const [extracted, setExtracted] = useState<ExtractedTransactionPreview[]>([])
  const [voiceShareConsent, setVoiceShareConsent] = useState(false)
  const [voiceBusy, setVoiceBusy] = useState(false)

  // Categories & CSV state
  const [newCategory, setNewCategory] = useState('')
  const [csvText, setCsvText] = useState('')
  const [csvPreview, setCsvPreview] = useState<{
    items: TransactionPayload[]
    duplicates: number
    saved: number
  } | null>(null)

  // Feedback
  const [submitting, setSubmitting] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null)

  const { data: categories = ['Food', 'Transport', 'Education'] } = useQuery({
    queryKey: ['categories'],
    queryFn: api.getCategories,
  })

  const { data: txPage, isLoading } = useQuery({
    queryKey: ['transactions', search, filterKind, filterCategory, offset],
    queryFn: () =>
      api.getTransactions({
        q: search.trim() || undefined,
        kind: filterKind || undefined,
        category: filterCategory || undefined,
        limit: 20,
        offset,
      }),
  })

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['transactions'] })
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    void queryClient.invalidateQueries({ queryKey: ['budgets'] })
    void queryClient.invalidateQueries({ queryKey: ['savings'] })
    void queryClient.invalidateQueries({ queryKey: ['predictions'] })
  }

  const resetForm = () => {
    setEditingId(null)
    setKind('expense')
    setAmountInput('')
    setCategory(categories[0] ?? 'Food')
    setDescription('')
    setOccurredOn(todayISO())
    setRecurring('none')
    setPendingDuplicate(null)
    setClassifyHint(null)
  }

  const handleClassify = async () => {
    if (!description.trim()) return
    try {
      const res = await api.classifyExpense(description.trim())
      const matched = categories.find(
        (c) => c.toLowerCase() === res.category.toLowerCase(),
      )
      if (matched) setCategory(matched)
      const conf = res.confidence !== null ? ` (${Math.round(res.confidence * 100)}%)` : ''
      setClassifyHint(`Suggested ${res.category}${conf} via ${res.method}`)
    } catch {
      setClassifyHint('Could not classify description right now.')
    }
  }

  const submitEntry = async (payload: TransactionPayload, confirmDuplicate = false) => {
    setSubmitting(true)
    setStatusMsg(null)
    try {
      if (editingId) {
        await api.updateTransaction(editingId, payload)
        setStatusMsg({ kind: 'success', text: 'Transaction updated.' })
      } else {
        await api.createTransaction(payload, confirmDuplicate)
        setStatusMsg({ kind: 'success', text: 'Transaction saved to ledger.' })
      }
      resetForm()
      invalidateAll()
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.detail.includes('Confirm')) {
        setPendingDuplicate(payload)
        setStatusMsg({
          kind: 'info',
          text: 'This matches an existing entry. Confirm below if you want to record it again.',
        })
      } else {
        setStatusMsg({
          kind: 'error',
          text: err instanceof Error ? err.message : 'Could not save entry.',
        })
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault()
    const minor = parseRupeesToPaise(amountInput)
    if (!minor || minor <= 0) {
      setStatusMsg({ kind: 'error', text: 'Enter a valid positive amount (up to 2 decimals).' })
      return
    }
    const payload: TransactionPayload = {
      kind,
      amount_minor: minor,
      category,
      description: description.trim(),
      occurred_on: occurredOn,
      recurring,
    }
    void submitEntry(payload, false)
  }

  const startEdit = (row: TransactionRecord) => {
    setEditingId(row.id)
    setKind(row.kind)
    setAmountInput(paiseToInput(row.amount_minor))
    setCategory(row.category)
    setDescription(row.description)
    setOccurredOn(row.occurred_on)
    setRecurring(row.recurring)
    setPendingDuplicate(null)
  }

  const handleDelete = async (id: string) => {
    setStatusMsg(null)
    try {
      await api.deleteTransaction(id)
      invalidateAll()
      setStatusMsg({ kind: 'success', text: 'Entry deleted.' })
    } catch (err) {
      setStatusMsg({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Could not delete entry.',
      })
    }
  }

  const handleExtractText = async (e: FormEvent) => {
    e.preventDefault()
    if (!voiceText.trim()) return
    setVoiceBusy(true)
    setStatusMsg(null)
    try {
      const res = await api.extractVoiceText(voiceText.trim())
      setExtracted(res.transactions)
    } catch (err) {
      setStatusMsg({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Could not extract items.',
      })
    } finally {
      setVoiceBusy(false)
    }
  }

  const handleAudioUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setVoiceBusy(true)
    setStatusMsg(null)
    try {
      const res = await api.transcribeVoiceAudio(file, voiceShareConsent)
      if (res.text) setVoiceText(res.text)
      setExtracted(res.transactions)
    } catch (err) {
      setStatusMsg({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Audio transcription failed.',
      })
    } finally {
      setVoiceBusy(false)
      e.target.value = ''
    }
  }

  const saveExtractedItems = async () => {
    if (extracted.length === 0) return
    setVoiceBusy(true)
    setStatusMsg(null)
    try {
      for (const item of extracted) {
        const catMatch =
          categories.find((c) => c.toLowerCase() === item.category.toLowerCase()) ??
          'Miscellaneous'
        await api.createTransaction(
          {
            kind: 'expense',
            amount_minor: item.amount_minor,
            category: catMatch,
            description: item.description,
            occurred_on: item.date,
            recurring: 'none',
          },
          true,
        )
      }
      setExtracted([])
      setVoiceText('')
      invalidateAll()
      setStatusMsg({ kind: 'success', text: 'Saved extracted entries to your ledger.' })
    } catch (err) {
      setStatusMsg({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to save extracted items.',
      })
    } finally {
      setVoiceBusy(false)
    }
  }

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault()
    if (!newCategory.trim()) return
    try {
      await api.addCategory(newCategory.trim())
      setNewCategory('')
      void queryClient.invalidateQueries({ queryKey: ['categories'] })
      setStatusMsg({ kind: 'success', text: 'Custom category added.' })
    } catch (err) {
      setStatusMsg({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Could not add category.',
      })
    }
  }

  const handleExportCsv = async () => {
    try {
      const csv = await api.exportTransactionsCsv()
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'finwise-transactions.csv'
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setStatusMsg({
        kind: 'error',
        text: err instanceof Error ? err.message : 'CSV export failed.',
      })
    }
  }

  const handleCsvPreview = async (confirm: boolean) => {
    if (!csvText.trim()) return
    try {
      const res = await api.importTransactionsCsv(csvText, confirm)
      setCsvPreview(confirm ? null : res)
      if (confirm) {
        setCsvText('')
        invalidateAll()
        setStatusMsg({ kind: 'success', text: `Imported ${res.saved} rows (${res.duplicates} duplicates skipped).` })
      }
    } catch (err) {
      setStatusMsg({
        kind: 'error',
        text: err instanceof Error ? err.message : 'CSV check failed.',
      })
    }
  }

  const handleApplyRecurring = async () => {
    try {
      const res = await api.applyRecurring()
      invalidateAll()
      setStatusMsg({
        kind: 'info',
        text: res.created > 0 ? `Materialized ${res.created} due recurring entries.` : 'No due recurring entries.',
      })
    } catch (err) {
      setStatusMsg({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Recurring sync failed.',
      })
    }
  }

  return (
    <PageMotion>
      <PageHeader
        title="Ledger & Quick Voice Entry"
        subtitle="Record income and expenses in exact paise, preview natural-language entries, or import/export CSV."
        actions={
          <>
            <button type="button" onClick={() => void handleApplyRecurring()} className="btn-secondary text-xs py-2">
              <RefreshCw className="w-3.5 h-3.5" /> Sync Recurring
            </button>
            <button type="button" onClick={() => void handleExportCsv()} className="btn-secondary text-xs py-2">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </>
        }
      />

      {statusMsg && (
        <div className="mb-5">
          <AlertBanner
            kind={statusMsg.kind}
            message={statusMsg.text}
            onDismiss={() => setStatusMsg(null)}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <form onSubmit={handleFormSubmit} className="lg:col-span-5 card-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              {editingId ? 'Edit Transaction' : 'New Transaction'}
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
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Amount (₹)
              </label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="80.50"
                className="input-field tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Date
              </label>
              <input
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
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Description
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={240}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Canteen lunch or bus pass"
                className="input-field flex-1"
              />
              <button
                type="button"
                onClick={() => void handleClassify()}
                title="Suggest category using ML classifier"
                className="btn-secondary px-3 text-xs shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-violet-500" /> Suggest
              </button>
            </div>
            {classifyHint && (
              <p className="text-[11px] text-violet-600 dark:text-violet-400 mt-1">{classifyHint}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Repeats
              </label>
              <select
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

          {pendingDuplicate ? (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitEntry(pendingDuplicate, true)}
                className="flex-1 btn-accent"
              >
                <Check className="w-4 h-4" /> Confirm Duplicate Entry
              </button>
              <button
                type="button"
                onClick={() => setPendingDuplicate(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button type="submit" disabled={submitting} className="w-full btn-primary">
              <Plus className="w-4 h-4" />
              {submitting ? 'Saving...' : editingId ? 'Update Entry' : 'Save Entry'}
            </button>
          )}
        </form>

        <div className="lg:col-span-7 space-y-6">
          <div className="card-surface p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <Mic className="w-4 h-4 text-violet-500" />
                  Quick Natural-Language & Voice Entry
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Type or upload a short WAV note—always review the editable preview before saving.
                </p>
              </div>
            </div>

            <form onSubmit={handleExtractText} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                placeholder='e.g. "80 rupees canteen and 50.50 stationery yesterday"'
                className="input-field flex-1"
              />
              <button type="submit" disabled={voiceBusy} className="btn-accent shrink-0">
                Preview Items
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs border-t border-slate-200/70 dark:border-slate-800/70">
              <label className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={voiceShareConsent}
                  onChange={(e) => setVoiceShareConsent(e.target.checked)}
                  disabled={!profile?.external_ai}
                  className="rounded border-slate-300 text-violet-600"
                />
                <span>
                  {profile?.external_ai
                    ? 'Confirm sending WAV recording to configured speech provider'
                    : 'Enable External AI in Sharing & Privacy to upload WAV recordings'}
                </span>
              </label>
              <label className="btn-secondary py-1.5 px-3 text-xs cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload WAV (≤60s)</span>
                <input
                  type="file"
                  accept="audio/wav,.wav"
                  className="hidden"
                  onChange={(e) => void handleAudioUpload(e)}
                />
              </label>
            </div>

            {extracted.length > 0 && (
              <div className="space-y-3 pt-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Editable Extraction Preview ({extracted.length})
                </p>
                <div className="space-y-2">
                  {extracted.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800"
                    >
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          setExtracted((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, description: e.target.value } : r)),
                          )
                        }
                        className="input-field py-1.5 text-xs"
                      />
                      <select
                        value={
                          categories.find((c) => c.toLowerCase() === item.category.toLowerCase()) ??
                          item.category
                        }
                        onChange={(e) =>
                          setExtracted((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, category: e.target.value } : r)),
                          )
                        }
                        className="input-field py-1.5 text-xs"
                      >
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={item.date}
                        onChange={(e) =>
                          setExtracted((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, date: e.target.value } : r)),
                          )
                        }
                        className="input-field py-1.5 text-xs"
                      />
                      <div className="flex items-center justify-between gap-2 px-2">
                        <span className="text-xs font-semibold tabular-nums">
                          {formatMoney(item.amount_minor)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setExtracted((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-rose-500 text-xs hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={voiceBusy}
                    onClick={() => void saveExtractedItems()}
                    className="btn-primary text-xs py-2"
                  >
                    <Check className="w-3.5 h-3.5" /> Save Confirmed Entries
                  </button>
                  <button
                    type="button"
                    onClick={() => setExtracted([])}
                    className="btn-secondary text-xs py-2"
                  >
                    Discard Preview
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card-surface p-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-emerald-500" /> Custom Categories
              </h3>
              <form onSubmit={handleAddCategory} className="flex gap-2">
                <input
                  type="text"
                  maxLength={40}
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="New category name"
                  className="input-field py-1.5 text-xs flex-1"
                />
                <button type="submit" className="btn-secondary py-1.5 px-3 text-xs">
                  Add
                </button>
              </form>
            </div>

            <div className="card-surface p-4 space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-500" /> Import CSV
              </h3>
              <textarea
                rows={2}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="Paste exported CSV text to preview import..."
                className="input-field py-1.5 text-xs"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCsvPreview(false)}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  Preview CSV
                </button>
                {csvPreview && (
                  <button
                    type="button"
                    onClick={() => void handleCsvPreview(true)}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    Import {csvPreview.items.length} ({csvPreview.duplicates} dup skipped)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card-surface p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-semibold text-base text-slate-900 dark:text-white">
            Transaction History ({txPage?.total ?? 0})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setOffset(0)
                }}
                placeholder="Search notes..."
                className="input-field pl-8 py-1.5 text-xs w-44"
              />
            </div>
            <select
              value={filterKind}
              onChange={(e) => {
                setFilterKind(e.target.value as '' | TransactionKind)
                setOffset(0)
              }}
              className="input-field py-1.5 text-xs w-28"
            >
              <option value="">All kinds</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
            <select
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value)
                setOffset(0)
              }}
              className="input-field py-1.5 text-xs w-36"
            >
              <option value="">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isLoading ? (
          <LoadingPanel label="Loading ledger entries..." />
        ) : !txPage || txPage.items.length === 0 ? (
          <EmptyState
            icon={<Search className="w-5 h-5" />}
            title="No matching transactions"
            description="Add an entry above or adjust your search and category filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 pr-3">Category</th>
                  <th className="py-2.5 pr-3">Description</th>
                  <th className="py-2.5 pr-3 text-right">Amount</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60">
                {txPage.items.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-navy-850/50">
                    <td className="py-3 pr-3 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                      {row.occurred_on}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-navy-850 text-slate-700 dark:text-slate-300">
                        {row.category}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-slate-800 dark:text-slate-200">
                      {row.description || <span className="text-slate-400 italic">No note</span>}
                      {row.recurring !== 'none' && (
                        <span className="ml-2 text-[10px] uppercase font-semibold text-violet-500">
                          {row.recurring}
                        </span>
                      )}
                    </td>
                    <td
                      className={`py-3 pr-3 text-right font-semibold tabular-nums whitespace-nowrap ${
                        row.kind === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {row.kind === 'income' ? '+' : '-'}
                      {formatMoney(row.amount_minor)}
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
                        onClick={() => void handleDelete(row.id)}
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

        {txPage && txPage.total > 20 && (
          <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
            <span>
              Showing {offset + 1}–{Math.min(offset + 20, txPage.total)} of {txPage.total}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={offset === 0}
                onClick={() => setOffset((o) => Math.max(0, o - 20))}
                className="btn-secondary py-1 px-3 text-xs"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={offset + 20 >= txPage.total}
                onClick={() => setOffset((o) => o + 20)}
                className="btn-secondary py-1 px-3 text-xs"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </PageMotion>
  )
}
