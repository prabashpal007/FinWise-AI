import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, Plus, Receipt, UserPlus, Users } from 'lucide-react'
import { useFinWise } from '../store/FinWiseContext'
import { computeGroupBalancesAndSettlements } from '../lib/finance/math'
import { formatMoney, parseRupeesToPaise } from '../utils/money'
import { AlertBanner, EmptyState, PageHeader, PageMotion } from '../components/ui'

export function GroupsPage() {
  const { state, createGroup, addGroupMember, addGroupExpense } = useFinWise()
  const [selectedId, setSelectedId] = useState<string | null>(state.groups[0]?.id ?? null)
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)

  const [groupName, setGroupName] = useState('')
  const [membersInput, setMembersInput] = useState('Alex, Priya, Sam')
  const [newMember, setNewMember] = useState('')

  const [expDesc, setExpDesc] = useState('')
  const [expAmount, setExpAmount] = useState('')
  const [payerId, setPayerId] = useState('')
  const [method, setMethod] = useState<'equal' | 'unequal'>('equal')
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({})

  const activeGroup = state.groups.find((g) => g.id === selectedId) ?? state.groups[0] ?? null

  useEffect(() => {
    if (activeGroup && activeGroup.members.length > 0) {
      if (!activeGroup.members.some((m) => m.id === payerId)) {
        setPayerId(activeGroup.members[0].id)
      }
    }
  }, [activeGroup, payerId])

  const handleCreateGroup = (e: FormEvent) => {
    e.preventDefault()
    setNotice(null)
    const names = membersInput.split(',').map((s) => s.trim()).filter(Boolean)
    const res = createGroup(groupName, names)
    if (!res.ok) {
      setNotice({ kind: 'error', text: res.error ?? 'Could not create group.' })
      return
    }
    setGroupName('')
    setNotice({ kind: 'success', text: `Created group "${groupName.trim()}".` })
  }

  const handleAddMember = (e: FormEvent) => {
    e.preventDefault()
    if (!activeGroup) return
    const res = addGroupMember(activeGroup.id, newMember)
    if (!res.ok) {
      setNotice({ kind: 'error', text: res.error ?? 'Could not add friend.' })
      return
    }
    setNewMember('')
  }

  const handleAddExpense = (e: FormEvent) => {
    e.preventDefault()
    if (!activeGroup) return
    setNotice(null)
    const amountMinor = parseRupeesToPaise(expAmount)
    if (!amountMinor || amountMinor <= 0) {
      setNotice({ kind: 'error', text: 'Enter a valid positive amount.' })
      return
    }

    let customSplits: Record<string, number> | undefined
    if (method === 'unequal') {
      customSplits = {}
      for (const m of activeGroup.members) {
        const share = parseRupeesToPaise(customInputs[m.id] || '0')
        if (share === null) {
          setNotice({ kind: 'error', text: `Enter a valid rupee amount for ${m.name}.` })
          return
        }
        customSplits[m.id] = share
      }
    }

    const res = addGroupExpense(activeGroup.id, {
      description: expDesc,
      amountMinor,
      payerId: payerId || activeGroup.members[0].id,
      method,
      customSplits,
    })
    if (!res.ok) {
      setNotice({ kind: 'error', text: res.error ?? 'Could not add expense.' })
      return
    }
    setExpDesc('')
    setExpAmount('')
    setNotice({ kind: 'success', text: 'Group expense split and reconciled.' })
  }

  const computed = activeGroup ? computeGroupBalancesAndSettlements(activeGroup) : null
  const memberName = (id: string) =>
    activeGroup?.members.find((m) => m.id === id)?.name ?? 'Friend'

  return (
    <PageMotion>
      <PageHeader
        title="Group Expense Splitter"
        subtitle="Split school project, trip, or snack bills equally or unequally with exact paise reconciliation (no real transfers)."
      />

      {notice && (
        <div className="mb-5">
          <AlertBanner kind={notice.kind} message={notice.text} onDismiss={() => setNotice(null)} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-5">
          <form onSubmit={handleCreateGroup} className="card-surface p-5 space-y-3">
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              Create Group
            </h2>
            <input
              type="text"
              required
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name (e.g., School Picnic)"
              className="input-field"
            />
            <input
              type="text"
              required
              value={membersInput}
              onChange={(e) => setMembersInput(e.target.value)}
              placeholder="Friends (comma-separated)"
              className="input-field text-xs"
            />
            <button type="submit" className="w-full btn-primary text-xs">
              <Plus className="w-4 h-4" /> Create Group
            </button>
          </form>

          <div className="card-surface p-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-1">
              Groups ({state.groups.length})
            </h3>
            {state.groups.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedId(g.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  activeGroup?.id === g.id
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    : 'hover:bg-slate-100 dark:hover:bg-navy-850 text-slate-700 dark:text-slate-300'
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8">
          {!activeGroup || !computed ? (
            <EmptyState
              icon={<Users className="w-6 h-6" />}
              title="No group selected"
              description="Create a group on the left to start splitting costs."
            />
          ) : (
            <div className="space-y-6">
              <div className="card-surface p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {activeGroup.name}
                  </h2>
                  <form onSubmit={handleAddMember} className="flex gap-2">
                    <input
                      type="text"
                      value={newMember}
                      onChange={(e) => setNewMember(e.target.value)}
                      placeholder="Add friend"
                      className="input-field py-1.5 px-3 text-xs w-36"
                    />
                    <button type="submit" className="btn-secondary py-1.5 px-3 text-xs">
                      <UserPlus className="w-3.5 h-3.5" /> Add
                    </button>
                  </form>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {activeGroup.members.map((m) => {
                    const bal = computed.balances[m.id] ?? 0
                    return (
                      <div
                        key={m.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800"
                      >
                        <p className="text-xs text-slate-500">{m.name}</p>
                        <p
                          className={`text-base font-bold tabular-nums mt-0.5 ${
                            bal > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : bal < 0
                                ? 'text-rose-500'
                                : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {bal > 0 ? '+' : ''}
                          {formatMoney(bal)}
                        </p>
                      </div>
                    )
                  })}
                </div>

                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Simplified Settlements
                  </h3>
                  {computed.settlements.length === 0 ? (
                    <p className="text-xs text-slate-500">All members are settled up.</p>
                  ) : (
                    computed.settlements.map((s, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm font-medium">
                        <span>{memberName(s.senderId)}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-emerald-500" />
                        <span>{memberName(s.recipientId)}</span>
                        <span className="ml-auto font-bold tabular-nums text-emerald-600 dark:text-emerald-300">
                          {formatMoney(s.amountMinor)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <form onSubmit={handleAddExpense} className="card-surface p-5 space-y-4">
                <h3 className="font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-violet-500" /> Add Shared Expense
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    value={expDesc}
                    onChange={(e) => setExpDesc(e.target.value)}
                    placeholder="Description"
                    className="input-field"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="Total ₹"
                    className="input-field tabular-nums"
                  />
                  <select
                    value={payerId}
                    onChange={(e) => setPayerId(e.target.value)}
                    className="input-field"
                  >
                    {activeGroup.members.map((m) => (
                      <option key={m.id} value={m.id}>
                        Paid by {m.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as 'equal' | 'unequal')}
                    className="input-field"
                  >
                    <option value="equal">Equal Split</option>
                    <option value="unequal">Unequal (Custom ₹)</option>
                  </select>
                </div>

                {method === 'unequal' && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60">
                    {activeGroup.members.map((m) => (
                      <div key={m.id}>
                        <label className="block text-[11px] text-slate-500 mb-1">
                          {m.name} share (₹)
                        </label>
                        <input
                          type="text"
                          value={customInputs[m.id] ?? ''}
                          onChange={(e) =>
                            setCustomInputs((prev) => ({ ...prev, [m.id]: e.target.value }))
                          }
                          placeholder="0.00"
                          className="input-field py-1.5 text-xs tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <button type="submit" className="btn-primary text-xs">
                  Record Shared Expense
                </button>
              </form>

              <div className="card-surface p-5 space-y-2">
                <h3 className="font-semibold text-base text-slate-900 dark:text-white">
                  Expense Log ({activeGroup.expenses.length})
                </h3>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {activeGroup.expenses.map((e) => (
                    <div key={e.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">
                          {e.description}
                        </p>
                        <p className="text-xs text-slate-500">
                          Paid by {memberName(e.payerId)} · {e.method} split · {e.createdAt}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums">
                        {formatMoney(e.amountMinor)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageMotion>
  )
}
