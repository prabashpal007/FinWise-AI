import { useState, type FormEvent } from 'react'
import { CheckCircle2, Compass, Shield } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { AlertBanner } from '../components/ui'
import type { AgeRange, KnowledgeLevel, ProfileLanguage } from '../types/api'

const DEFAULT_CATEGORIES = [
  'Food',
  'Transport',
  'Education',
  'Stationery',
  'Entertainment',
  'Games',
  'Shopping',
]

export function OnboardingPage() {
  const { profile, updateProfile, signOut } = useAuth()
  const isGuardian = profile?.role === 'guardian'

  const [ageRange, setAgeRange] = useState<AgeRange>(
    isGuardian ? 'adult' : '13-15',
  )
  const [language, setLanguage] = useState<ProfileLanguage>('English')
  const [knowledgeLevel, setKnowledgeLevel] = useState<KnowledgeLevel>('beginner')
  const [selectedCategories, setSelectedCategories] = useState<string[]>([
    'Food',
    'Transport',
    'Education',
  ])
  const [savingsInterest, setSavingsInterest] = useState('')
  const [consent, setConsent] = useState(true)
  const [externalAi, setExternalAi] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat],
    )
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!consent) {
      setError('Consent is required to store your learning and planning records.')
      return
    }
    setSaving(true)
    try {
      await updateProfile({
        role: profile?.role ?? 'student',
        age_range: isGuardian ? 'adult' : ageRange,
        language,
        knowledge_level: knowledgeLevel,
        consent,
        external_ai: externalAi,
        expense_categories: isGuardian ? [] : selectedCategories,
        savings_interest: isGuardian ? '' : savingsInterest.trim(),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl card-surface p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Set up your FinWise profile
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Personalize your mentor language, age band, and privacy preferences.
              </p>
            </div>
          </div>
          <button type="button" onClick={signOut} className="btn-secondary py-1.5 px-3 text-xs">
            Exit
          </button>
        </div>

        {error && <AlertBanner kind="error" message={error} />}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!isGuardian && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Student Age Group
                </label>
                <select
                  value={ageRange}
                  onChange={(e) => setAgeRange(e.target.value as AgeRange)}
                  className="input-field"
                >
                  <option value="10-12">10–12 years</option>
                  <option value="13-15">13–15 years</option>
                  <option value="16-18">16–18 years</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Preferred Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as ProfileLanguage)}
                className="input-field"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi (हिन्दी)</option>
                <option value="Hinglish">Hinglish</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Finance Familiarity
              </label>
              <select
                value={knowledgeLevel}
                onChange={(e) => setKnowledgeLevel(e.target.value as KnowledgeLevel)}
                className="input-field"
              >
                <option value="beginner">Beginner — Basics & Pocket Money</option>
                <option value="intermediate">Intermediate — Budgeting & Fraud Safety</option>
                <option value="advanced">Advanced — Compounding & Buffers</option>
              </select>
            </div>

            {!isGuardian && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  First Savings Interest (optional)
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={savingsInterest}
                  onChange={(e) => setSavingsInterest(e.target.value)}
                  placeholder="e.g., Science kit, Bicycle, School trip"
                  className="input-field"
                />
              </div>
            )}
          </div>

          {!isGuardian && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Categories You Track Most
              </label>
              <div className="flex flex-wrap gap-2">
                {DEFAULT_CATEGORIES.map((cat) => {
                  const active = selectedCategories.includes(cat)
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-navy-950/60 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Shield className="w-4 h-4 text-emerald-500" />
              Privacy & Consent Controls
            </div>
            <label className="flex items-start gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-slate-700 dark:text-slate-300">
                I agree to store my practice ledger, goals, and quiz progress on FinWise AI. You can
                export or delete everything anytime.
              </span>
            </label>
            <label className="flex items-start gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={externalAi}
                onChange={(e) => setExternalAi(e.target.checked)}
                className="mt-1 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
              />
              <span className="text-slate-600 dark:text-slate-400">
                Optional: Allow sending mentor questions or uploaded WAV recordings to configured
                external AI providers (stays off unless enabled).
              </span>
            </label>
          </div>

          <button type="submit" disabled={saving} className="w-full btn-primary py-3">
            <CheckCircle2 className="w-4 h-4" />
            {saving ? 'Saving profile...' : 'Continue to Workspace'}
          </button>
        </form>
      </div>
    </div>
  )
}
