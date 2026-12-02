import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Calendar, KeyRound, ShieldCheck, Sparkles, Trash2 } from 'lucide-react'
import { api } from '../services/api'
import { formatMoney, offsetDateISO, parseRupeesToPaise } from '../utils/money'
import {
  AlertBanner,
  EmptyState,
  LoadingPanel,
  PageHeader,
  PageMotion,
} from '../components/ui'

export function GuardianPage() {
  const queryClient = useQueryClient()
  const [code, setCode] = useState('')
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)
  const [summaries, setSummaries] = useState<
    Record<string, { allocated_minor: number; weekly_budget_minor: number }>
  >({})
  const [challengeInputs, setChallengeInputs] = useState<Record<string, string>>({})
  const [allowanceInputs, setAllowanceInputs] = useState<
    Record<string, { amount: string; frequency: 'weekly' | 'monthly'; nextDate: string }>
  >({})

  const { data: links = [], isLoading } = useQuery({
    queryKey: ['guardian-links'],
    queryFn: api.getGuardianLinks,
  })

  const handleAccept = async (e: FormEvent) => {
    e.preventDefault()
    setNotice(null)
    try {
      await api.acceptGuardianInvite(code.trim())
      setCode('')
      void queryClient.invalidateQueries({ queryKey: ['guardian-links'] })
      setNotice({ kind: 'success', text: 'Invite redeemed. Student link is now active.' })
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Invite invalid, expired, or used.',
      })
    }
  }

  const handleFetchSummary = async (linkId: string) => {
    setNotice(null)
    try {
      const res = await api.getGuardianSummary(linkId)
      setSummaries((prev) => ({ ...prev, [linkId]: res }))
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Permission not granted by student.',
      })
    }
  }

  const handleAssignChallenge = async (linkId: string) => {
    const title = (challengeInputs[linkId] ?? '').trim()
    if (!title) return
    setNotice(null)
    try {
      await api.createGuardianChallenge(linkId, title)
      setChallengeInputs((prev) => ({ ...prev, [linkId]: '' }))
      setNotice({ kind: 'success', text: 'Learning challenge sent to student.' })
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Could not assign challenge.',
      })
    }
  }

  const handleSetAllowance = async (linkId: string) => {
    const cfg = allowanceInputs[linkId] ?? {
      amount: '500',
      frequency: 'weekly' as const,
      nextDate: offsetDateISO(7),
    }
    const minor = parseRupeesToPaise(cfg.amount)
    if (minor === null) {
      setNotice({ kind: 'error', text: 'Enter a valid allowance amount.' })
      return
    }
    setNotice(null)
    try {
      await api.setGuardianAllowance(linkId, {
        amount_minor: minor,
        frequency: cfg.frequency,
        next_date: cfg.nextDate,
      })
      setNotice({ kind: 'success', text: 'Student allowance schedule updated.' })
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Could not update student allowance.',
      })
    }
  }

  const handleRevoke = async (linkId: string) => {
    try {
      await api.revokeGuardianLink(linkId)
      void queryClient.invalidateQueries({ queryKey: ['guardian-links'] })
      setNotice({ kind: 'success', text: 'Guardian link revoked.' })
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Revocation failed.',
      })
    }
  }

  if (isLoading) return <LoadingPanel label="Loading guardian links..." />

  return (
    <PageMotion>
      <PageHeader
        title="Guardian Companion Hub"
        subtitle="Redeem student-issued single-use codes and interact only with permissions they choose to share."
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

      <form onSubmit={handleAccept} className="card-surface p-5 mb-6 flex flex-col sm:flex-row gap-3 items-end">
        <div className="flex-1 w-full">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            Redeem 15-Minute Student Invite Code
          </label>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              minLength={20}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Paste single-use invite code from student..."
              className="input-field pl-10"
            />
          </div>
        </div>
        <button type="submit" className="btn-primary shrink-0">
          Connect Student Link
        </button>
      </form>

      {links.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="w-6 h-6" />}
          title="No active student links"
          description="Ask the student to generate an invite code in Sharing & Privacy, then paste it above within 15 minutes."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {links.map((link, idx) => {
            const sum = summaries[link.id]
            const allowCfg = allowanceInputs[link.id] ?? {
              amount: '500',
              frequency: 'weekly' as const,
              nextDate: offsetDateISO(7),
            }
            return (
              <div key={link.id} className="card-surface p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-base text-slate-900 dark:text-white">
                      Linked Student #{idx + 1}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Permissions:{' '}
                      {[
                        link.summary && 'Summary',
                        link.challenges && 'Challenges',
                        link.allowance && 'Allowance',
                      ]
                        .filter(Boolean)
                        .join(', ') || 'None'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRevoke(link.id)}
                    className="btn-secondary py-1.5 px-3 text-xs text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Unlink
                  </button>
                </div>

                {link.summary && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Shared Financial Summary
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleFetchSummary(link.id)}
                        className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline"
                      >
                        Load Summary
                      </button>
                    </div>
                    {sum && (
                      <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                        <div>
                          <p className="text-slate-500">Saved in Goals</p>
                          <p className="font-bold tabular-nums text-sm text-emerald-600 dark:text-emerald-400">
                            {formatMoney(sum.allocated_minor)}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">Weekly Budget Cap</p>
                          <p className="font-bold tabular-nums text-sm">
                            {formatMoney(sum.weekly_budget_minor)}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {link.challenges && (
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                      Send Learning Challenge
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={challengeInputs[link.id] ?? ''}
                        onChange={(e) =>
                          setChallengeInputs((prev) => ({ ...prev, [link.id]: e.target.value }))
                        }
                        placeholder="e.g., Track lunch spend for 5 days"
                        className="input-field py-1.5 text-xs flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => void handleAssignChallenge(link.id)}
                        className="btn-accent py-1.5 px-3 text-xs"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                )}

                {link.allowance && (
                  <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                      Update Allowance Schedule
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={allowCfg.amount}
                        onChange={(e) =>
                          setAllowanceInputs((prev) => ({
                            ...prev,
                            [link.id]: { ...allowCfg, amount: e.target.value },
                          }))
                        }
                        placeholder="₹"
                        className="input-field py-1.5 text-xs tabular-nums"
                      />
                      <select
                        value={allowCfg.frequency}
                        onChange={(e) =>
                          setAllowanceInputs((prev) => ({
                            ...prev,
                            [link.id]: {
                              ...allowCfg,
                              frequency: e.target.value as 'weekly' | 'monthly',
                            },
                          }))
                        }
                        className="input-field py-1.5 text-xs"
                      >
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                      <input
                        type="date"
                        value={allowCfg.nextDate}
                        onChange={(e) =>
                          setAllowanceInputs((prev) => ({
                            ...prev,
                            [link.id]: { ...allowCfg, nextDate: e.target.value },
                          }))
                        }
                        className="input-field py-1.5 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleSetAllowance(link.id)}
                      className="btn-primary py-1.5 text-xs w-full"
                    >
                      Save Allowance Schedule
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </PageMotion>
  )
}
