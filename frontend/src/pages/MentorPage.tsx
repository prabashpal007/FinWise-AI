import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Bot, Eraser, Send, Sparkles } from 'lucide-react'
import { useFinWise } from '../store/FinWiseContext'
import type { MentorLanguage } from '../types/domain'
import { formatMoney } from '../utils/money'
import { PageHeader, PageMotion } from '../components/ui'

const SUGGESTED_QUESTIONS = [
  'Can I afford headphones worth ₹800?',
  'How much money do I have left?',
  'Where am I spending the most money?',
  'How can I save ₹5,000?',
  'Why am I running out of pocket money?',
  'What is compound interest?',
  'What is inflation?',
  'How can I reduce unnecessary expenses?',
]

export function MentorPage() {
  const { state, snapshot, sendMentorMessage, clearMentorChat } = useFinWise()
  const [lang, setLang] = useState<MentorLanguage>(
    state.profile.language === 'Hindi'
      ? 'hi'
      : state.profile.language === 'Hinglish'
        ? 'hinglish'
        : 'en',
  )
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [state.mentorHistory.length, typing])

  const handleAsk = async (questionText: string) => {
    const trimmed = questionText.trim()
    if (!trimmed || typing) return
    setInput('')
    setTyping(true)
    try {
      await sendMentorMessage(trimmed, lang)
    } finally {
      setTyping(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void handleAsk(input)
  }

  return (
    <PageMotion>
      <PageHeader
        title="AI Mentor — Simulation Mode"
        subtitle="Conversational guidance powered by deterministic financial math, intent detection, and your live demo ledger (no external LLM calls)."
        actions={
          <div className="flex items-center gap-2">
            <select
              aria-label="Mentor language"
              value={lang}
              onChange={(e) => setLang(e.target.value as MentorLanguage)}
              className="input-field py-2 px-3 text-xs w-28"
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="hinglish">Hinglish</option>
            </select>
            <button
              type="button"
              onClick={clearMentorChat}
              className="btn-secondary py-2 px-3 text-xs"
            >
              <Eraser className="w-3.5 h-3.5" /> Clear Chat
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 card-surface p-5 flex flex-col h-[640px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-sm text-slate-900 dark:text-white">
                  AI Mentor — Simulation Mode
                </p>
                <p className="text-[11px] text-slate-500">
                  Live context: Spendable {formatMoney(snapshot.spendableBalanceMinor)} · Month spent{' '}
                  {formatMoney(snapshot.currentMonthExpensesMinor)}
                </p>
              </div>
            </div>
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-700 dark:text-violet-300 font-medium">
              Local Rule Engine
            </span>
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
            {state.mentorHistory.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm space-y-3 ${
                    msg.role === 'user'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-navy-850 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <p className="leading-relaxed">{msg.text}</p>

                  {msg.insightCards && msg.insightCards.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {msg.insightCards.map((card) => (
                        <div
                          key={card.label}
                          className="p-2.5 rounded-xl bg-white/80 dark:bg-navy-950/70 border border-slate-200/80 dark:border-slate-700/80"
                        >
                          <p className="text-[10px] uppercase tracking-wider text-slate-500">
                            {card.label}
                          </p>
                          <p className="text-xs font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                            {card.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.followUps && msg.followUps.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.followUps.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => void handleAsk(q)}
                          className="text-[11px] px-2.5 py-1 rounded-full bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-slate-700 dark:text-slate-300 transition"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}

                  {msg.sourceLabel && (
                    <p className="text-[10px] opacity-70">{msg.sourceLabel}</p>
                  )}
                </div>
              </div>
            ))}

            {typing && (
              <div className="flex justify-start">
                <div className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-navy-850 border border-slate-200 dark:border-slate-700 text-xs text-slate-500 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 animate-pulse text-violet-500" />
                  Calculating with your live financial data...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="pt-3 border-t border-slate-200 dark:border-slate-800 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about affordability, savings, spending, or money concepts..."
              className="input-field flex-1"
            />
            <button type="submit" disabled={typing} className="btn-accent shrink-0">
              <Send className="w-4 h-4" /> Send
            </button>
          </form>
        </div>

        <div className="lg:col-span-4 space-y-5">
          <div className="card-surface p-5 space-y-3">
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              Suggested Questions
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tap any question to test real-time calculations against Alex’s current balances.
            </p>
            <div className="space-y-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void handleAsk(q)}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 hover:bg-slate-50 dark:hover:bg-navy-850 text-xs font-medium text-slate-700 dark:text-slate-200 transition"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="card-surface p-5 space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              Simulation Mode Notice
            </p>
            <p>
              Responses are generated locally using intent classification, keyword rules, and
              exact arithmetic on your current transactions and goals—not an external LLM API.
            </p>
          </div>
        </div>
      </div>
    </PageMotion>
  )
}
