import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  FlaskConical,
  ShieldAlert,
  Sparkles,
  Trophy,
} from 'lucide-react'
import { api } from '../services/api'
import { formatMoney, parseRupeesToPaise } from '../utils/money'
import {
  AlertBanner,
  LoadingPanel,
  PageHeader,
  PageMotion,
  StatCard,
} from '../components/ui'
import type { LabSimulationResult, LessonItem, QuizGradeResult } from '../types/api'

const LAB_MODES = [
  { id: 'compound', label: 'Compound Interest' },
  { id: 'simple', label: 'Simple Interest' },
  { id: 'inflation', label: 'Inflation Impact' },
  { id: 'diversification', label: 'Diversification' },
  { id: 'emergency', label: 'Emergency Buffer' },
  { id: 'budget', label: 'Trip Fund Burn' },
] as const

export function LearnPage() {
  const queryClient = useQueryClient()
  const [pathFilter, setPathFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All')
  const [selectedChoices, setSelectedChoices] = useState<Record<string, number>>({})
  const [quizFeedback, setQuizFeedback] = useState<Record<string, QuizGradeResult>>({})
  const [quizBusy, setQuizBusy] = useState<string | null>(null)

  // Lab state
  const [labMode, setLabMode] = useState<(typeof LAB_MODES)[number]['id']>('compound')
  const [principal, setPrincipal] = useState('1000')
  const [rate, setRate] = useState(10)
  const [years, setYears] = useState(5)
  const [monthly, setMonthly] = useState('100')
  const [labResult, setLabResult] = useState<LabSimulationResult | null>(null)
  const [labError, setLabError] = useState<string | null>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: ['learning'],
    queryFn: api.getLearning,
  })

  const handleGrade = async (lesson: LessonItem) => {
    const choice = selectedChoices[lesson.id]
    if (choice === undefined) return
    setQuizBusy(lesson.id)
    try {
      const res = await api.submitQuiz(lesson.id, choice)
      setQuizFeedback((prev) => ({ ...prev, [lesson.id]: res }))
      void queryClient.invalidateQueries({ queryKey: ['learning'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    } finally {
      setQuizBusy(null)
    }
  }

  const handleRunLab = async (e: FormEvent) => {
    e.preventDefault()
    setLabError(null)
    const principalMinor = parseRupeesToPaise(principal || '0')
    const monthlyMinor = parseRupeesToPaise(monthly || '0')
    if (principalMinor === null || monthlyMinor === null) {
      setLabError('Enter valid rupee amounts.')
      return
    }
    try {
      const res = await api.runLab({
        mode: labMode,
        principal_minor: principalMinor,
        rate_percent: rate,
        years,
        monthly_minor: monthlyMinor,
      })
      setLabResult(res)
    } catch (err) {
      setLabError(err instanceof Error ? err.message : 'Simulation failed.')
    }
  }

  if (isLoading) return <LoadingPanel label="Loading financial curriculum and lab..." />
  if (error || !data) {
    return (
      <AlertBanner
        kind="error"
        message={error instanceof Error ? error.message : 'Could not load lessons.'}
      />
    )
  }

  const completedCount = data.lessons.filter((l) => l.completed).length
  const visibleLessons =
    pathFilter === 'All'
      ? data.lessons
      : data.lessons.filter((l) => l.path === pathFilter)

  return (
    <PageMotion>
      <PageHeader
        title="Financial Classroom & Money Lab"
        subtitle="Master budgeting, fraud awareness, and compounding through interactive lessons and fictional simulations."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Level & XP"
          value={`Level ${data.level}`}
          hint={`${data.xp} total XP earned`}
          icon={<Trophy className="w-5 h-5" />}
          tone="purple"
        />
        <StatCard
          label="Lessons Mastered"
          value={`${completedCount} / ${data.lessons.length}`}
          hint="Server-graded quizzes"
          icon={<BookOpen className="w-5 h-5" />}
          tone="emerald"
        />
        <StatCard
          label="Weekly Challenge"
          value={`${data.challenge.progress} / ${data.challenge.target}`}
          hint={data.challenge.title}
          icon={<Sparkles className="w-5 h-5" />}
          tone="amber"
        />
        <StatCard
          label="Badges Earned"
          value={String(data.badges.length)}
          hint={data.badges.join(', ') || 'Complete a lesson to earn'}
          icon={<Award className="w-5 h-5" />}
          tone="navy"
        />
      </div>

      {data.certificate && (
        <div className="mb-6">
          <AlertBanner
            kind="success"
            title="Completion Record Unlocked"
            message={data.certificate}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-5 card-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-violet-500" />
            <div>
              <h2 className="font-semibold text-base text-slate-900 dark:text-white">
                Fictional Money Lab
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Deterministic simulations for learning only (not real financial returns)
              </p>
            </div>
          </div>

          {labError && <AlertBanner kind="error" message={labError} />}

          <form onSubmit={handleRunLab} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Model</label>
              <select
                value={labMode}
                onChange={(e) => setLabMode(e.target.value as (typeof LAB_MODES)[number]['id'])}
                className="input-field"
              >
                {LAB_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="lab-principal" className="block text-xs font-medium text-slate-500 mb-1">
                  Starting (₹)
                </label>
                <input
                  id="lab-principal"
                  type="text"
                  value={principal}
                  onChange={(e) => setPrincipal(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="lab-monthly" className="block text-xs font-medium text-slate-500 mb-1">
                  Monthly (₹)
                </label>
                <input
                  id="lab-monthly"
                  type="text"
                  value={monthly}
                  onChange={(e) => setMonthly(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="lab-rate" className="block text-xs font-medium text-slate-500 mb-1">
                  Annual Rate (%)
                </label>
                <input
                  id="lab-rate"
                  type="number"
                  min={0}
                  max={30}
                  value={rate}
                  onChange={(e) => setRate(Number(e.target.value))}
                  className="input-field tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="lab-years" className="block text-xs font-medium text-slate-500 mb-1">
                  Years (1–30)
                </label>
                <input
                  id="lab-years"
                  type="number"
                  min={1}
                  max={30}
                  value={years}
                  onChange={(e) => setYears(Number(e.target.value))}
                  className="input-field tabular-nums"
                />
              </div>
            </div>
            <button type="submit" className="w-full btn-accent">
              <Calculator className="w-4 h-4" /> Run Fictional Simulation
            </button>
          </form>

          {labResult && (
            <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/30 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-violet-700 dark:text-violet-300">
                  Simulated Outcome
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-700 dark:text-violet-300">
                  Simulation Only
                </span>
              </div>
              <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {formatMoney(labResult.ending_minor)}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">{labResult.explanation}</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 card-surface p-5 space-y-4">
          <h2 className="font-semibold text-base text-slate-900 dark:text-white">
            Recommended Next Lessons
          </h2>
          {data.recommendations.length === 0 ? (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-800 dark:text-emerald-200">
              All lessons completed! Feel free to revisit any topic or test scenarios in the Money Lab.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {data.recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-semibold text-sm text-slate-900 dark:text-white">
                      {rec.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {rec.reason}
                    </p>
                  </div>
                  <a
                    href={`#lesson-${rec.id}`}
                    className="btn-secondary py-1.5 px-3 text-xs shrink-0"
                  >
                    Jump to Lesson
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-lg text-slate-900 dark:text-white">
            Curriculum & Fraud Safety Practice ({visibleLessons.length})
          </h2>
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 p-1">
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPathFilter(p)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                  pathFilter === p
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleLessons.map((lesson) => {
            const feedback = quizFeedback[lesson.id]
            const isFraud =
              lesson.explanation.toLowerCase().includes('urgency') ||
              lesson.title.toLowerCase().includes('fake') ||
              lesson.title.toLowerCase().includes('phishing')
            return (
              <article
                id={`lesson-${lesson.id}`}
                key={lesson.id}
                className="card-surface p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-navy-850 text-slate-600 dark:text-slate-300">
                      {isFraud && <ShieldAlert className="w-3 h-3 text-amber-500" />}
                      {lesson.path}
                    </span>
                    {lesson.completed && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" /> Completed
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    {lesson.title}
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300">{lesson.explanation}</p>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950/60 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                    <p>
                      <strong className="text-slate-800 dark:text-slate-200">Example:</strong>{' '}
                      {lesson.example}
                    </p>
                    <p>
                      <strong className="text-slate-800 dark:text-slate-200">Activity:</strong>{' '}
                      {lesson.activity}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {lesson.question}
                  </p>
                  <div className="space-y-1.5">
                    {lesson.options.map((opt, idx) => (
                      <label
                        key={idx}
                        className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                          selectedChoices[lesson.id] === idx
                            ? 'border-emerald-500 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-navy-850'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`quiz-${lesson.id}`}
                          checked={selectedChoices[lesson.id] === idx}
                          onChange={() =>
                            setSelectedChoices((prev) => ({ ...prev, [lesson.id]: idx }))
                          }
                          className="text-emerald-600"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={selectedChoices[lesson.id] === undefined || quizBusy === lesson.id}
                    onClick={() => void handleGrade(lesson)}
                    className="btn-primary py-2 text-xs w-full"
                  >
                    {quizBusy === lesson.id ? 'Checking...' : 'Check Answer'}
                  </button>
                  {feedback && (
                    <AlertBanner
                      kind={feedback.correct ? 'success' : 'warning'}
                      message={`${feedback.correct ? 'Correct!' : 'Try again:'} ${feedback.feedback}`}
                    />
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </PageMotion>
  )
}
