import { useState } from 'react'
import { Award, BookOpen, CheckCircle2, ShieldAlert, Sparkles, Trophy } from 'lucide-react'
import { useFinWise } from '../store/FinWiseContext'
import { BADGE_DEFINITIONS, DEMO_LESSONS } from '../mocks/educationData'
import { AlertBanner, PageHeader, PageMotion, StatCard } from '../components/ui'

export function AchievementsPage() {
  const {
    state,
    xp,
    level,
    earnedBadges,
    weeklyChallenges,
    submitQuizAnswer,
  } = useFinWise()

  const [levelFilter, setLevelFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All')
  const [choices, setChoices] = useState<Record<string, number>>({})
  const [feedback, setFeedback] = useState<
    Record<string, { correct: boolean; feedback: string; xpAwarded: number }>
  >({})

  const visibleLessons =
    levelFilter === 'All'
      ? DEMO_LESSONS
      : DEMO_LESSONS.filter((l) => l.level === levelFilter)

  const handleCheck = (lessonId: string) => {
    const choice = choices[lessonId]
    if (choice === undefined) return
    const res = submitQuizAnswer(lessonId, choice)
    setFeedback((prev) => ({ ...prev, [lessonId]: res }))
  }

  return (
    <PageMotion>
      <PageHeader
        title="Achievements, Lessons & Challenges"
        subtitle="Build real financial literacy across all 9 student modules, earn XP, and unlock badges."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Level & XP"
          value={`Level ${level}`}
          hint={`${xp} XP earned`}
          icon={<Trophy className="w-5 h-5" />}
          tone="purple"
        />
        <StatCard
          label="Modules Mastered"
          value={`${state.completedLessonIds.length} / ${DEMO_LESSONS.length}`}
          hint="Interactive lessons + quizzes"
          icon={<BookOpen className="w-5 h-5" />}
          tone="emerald"
        />
        <StatCard
          label="Badges Unlocked"
          value={`${earnedBadges.length} / ${BADGE_DEFINITIONS.length}`}
          hint="Keep tracking & learning"
          icon={<Award className="w-5 h-5" />}
          tone="amber"
        />
        <StatCard
          label="Weekly Challenges"
          value={`${weeklyChallenges.filter((c) => c.completed).length} / ${weeklyChallenges.length}`}
          hint="Active habits"
          icon={<Sparkles className="w-5 h-5" />}
          tone="navy"
        />
      </div>

      {/* Badges & Weekly Challenges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-6 card-surface p-5 space-y-3">
          <h2 className="font-semibold text-base text-slate-900 dark:text-white">
            Achievement Badges
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {BADGE_DEFINITIONS.map((b) => {
              const unlocked = earnedBadges.some((eb) => eb.id === b.id)
              return (
                <div
                  key={b.id}
                  className={`p-3.5 rounded-xl border ${
                    unlocked
                      ? 'bg-emerald-500/10 border-emerald-500/30'
                      : 'bg-slate-50 dark:bg-navy-950/50 border-slate-200 dark:border-slate-800 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">
                      {b.name}
                    </span>
                    {unlocked && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {b.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        <div className="lg:col-span-6 card-surface p-5 space-y-3">
          <h2 className="font-semibold text-base text-slate-900 dark:text-white">
            Weekly Financial Challenges
          </h2>
          <div className="space-y-3">
            {weeklyChallenges.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span className="text-slate-900 dark:text-white">{c.title}</span>
                  <span className="text-xs text-violet-500">+{c.xpReward} XP</span>
                </div>
                <p className="text-xs text-slate-500">{c.description}</p>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${Math.round((c.currentCount / c.targetCount) * 100)}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Progress: {c.currentCount} / {c.targetCount} {c.completed ? '· Completed!' : ''}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Lessons & Quizzes */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-lg text-slate-900 dark:text-white">
            Interactive Financial Education Modules ({visibleLessons.length})
          </h2>
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 p-1">
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                  levelFilter === lvl
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleLessons.map((lesson) => {
            const done = state.completedLessonIds.includes(lesson.id)
            const fb = feedback[lesson.id]
            return (
              <article
                key={lesson.id}
                className="card-surface p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-navy-850 text-slate-600 dark:text-slate-300">
                      {lesson.topic.includes('fraud') && (
                        <ShieldAlert className="w-3 h-3 text-amber-500" />
                      )}
                      {lesson.level} · {lesson.topic}
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500">
                        <CheckCircle2 className="w-4 h-4" /> Mastered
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
                      {lesson.workedExample}
                    </p>
                    <p>
                      <strong className="text-slate-800 dark:text-slate-200">Practice:</strong>{' '}
                      {lesson.tryItPrompt}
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
                          choices[lesson.id] === idx
                            ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`quiz-${lesson.id}`}
                          checked={choices[lesson.id] === idx}
                          onChange={() =>
                            setChoices((prev) => ({ ...prev, [lesson.id]: idx }))
                          }
                          className="text-emerald-600"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={choices[lesson.id] === undefined}
                    onClick={() => handleCheck(lesson.id)}
                    className="w-full btn-primary py-2 text-xs"
                  >
                    Submit Quiz (+{lesson.xpReward} XP)
                  </button>
                  {fb && (
                    <AlertBanner
                      kind={fb.correct ? 'success' : 'warning'}
                      message={`${fb.correct ? 'Correct!' : 'Review:'} ${fb.feedback}`}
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
