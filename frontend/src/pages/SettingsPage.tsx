import { useState, type FormEvent } from 'react'
import { Download, Moon, RotateCcw, Shield, Sun } from 'lucide-react'
import { useFinWise } from '../store/FinWiseContext'
import { paiseToInput, parseRupeesToPaise } from '../utils/money'
import { AlertBanner, PageHeader, PageMotion } from '../components/ui'

export function SettingsPage() {
  const { state, updateProfile, toggleTheme, resetDemoData } = useFinWise()

  const [name, setName] = useState(state.profile.name)
  const [age, setAge] = useState(state.profile.age)
  const [language, setLanguage] = useState(state.profile.language)
  const [knowledgeLevel, setKnowledgeLevel] = useState(state.profile.knowledgeLevel)
  const [allowanceRs, setAllowanceRs] = useState(paiseToInput(state.profile.monthlyAllowanceMinor))
  const [nextDate, setNextDate] = useState(state.profile.nextAllowanceDate)
  const [confirmReset, setConfirmReset] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null)

  const handleSave = (e: FormEvent) => {
    e.preventDefault()
    const allowanceMinor = parseRupeesToPaise(allowanceRs)
    if (!allowanceMinor || allowanceMinor <= 0) {
      setNotice({ kind: 'error', text: 'Enter a valid monthly allowance amount.' })
      return
    }
    updateProfile({
      name: name.trim() || 'Alex',
      age: Math.max(10, Math.min(18, age)),
      language,
      knowledgeLevel,
      monthlyAllowanceMinor: allowanceMinor,
      nextAllowanceDate: nextDate,
    })
    setNotice({ kind: 'success', text: 'Preferences saved locally.' })
  }

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'finwise-demo-backup.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleReset = () => {
    resetDemoData()
    setConfirmReset(false)
    setName('Alex')
    setAge(16)
    setLanguage('English')
    setKnowledgeLevel('beginner')
    setAllowanceRs('3000')
    setNotice({ kind: 'info', text: 'Demo data reset to Alex’s original deterministic snapshot.' })
  }

  return (
    <PageMotion>
      <PageHeader
        title="Settings & Demo Controls"
        subtitle="Customize student preferences, switch Dark/Light mode, export local data, or reset the demo dataset."
      />

      {notice && (
        <div className="mb-5">
          <AlertBanner kind={notice.kind} message={notice.text} onDismiss={() => setNotice(null)} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSave} className="lg:col-span-7 card-surface p-5 space-y-4">
          <h2 className="font-semibold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-500" />
            Student Profile & Preferences
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="set-name" className="block text-xs font-medium text-slate-500 mb-1">
                Display Name (Fictional)
              </label>
              <input
                id="set-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="set-age" className="block text-xs font-medium text-slate-500 mb-1">
                Age (10–18)
              </label>
              <input
                id="set-age"
                type="number"
                min={10}
                max={18}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="set-lang" className="block text-xs font-medium text-slate-500 mb-1">
                Preferred Language
              </label>
              <select
                id="set-lang"
                value={language}
                onChange={(e) =>
                  setLanguage(e.target.value as 'English' | 'Hindi' | 'Hinglish')
                }
                className="input-field"
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Hinglish">Hinglish</option>
              </select>
            </div>
            <div>
              <label htmlFor="set-lvl" className="block text-xs font-medium text-slate-500 mb-1">
                Knowledge Level
              </label>
              <select
                id="set-lvl"
                value={knowledgeLevel}
                onChange={(e) =>
                  setKnowledgeLevel(
                    e.target.value as 'beginner' | 'intermediate' | 'advanced',
                  )
                }
                className="input-field"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label htmlFor="set-allow" className="block text-xs font-medium text-slate-500 mb-1">
                Monthly Pocket Money (₹)
              </label>
              <input
                id="set-allow"
                type="text"
                value={allowanceRs}
                onChange={(e) => setAllowanceRs(e.target.value)}
                className="input-field tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="set-date" className="block text-xs font-medium text-slate-500 mb-1">
                Next Allowance Date
              </label>
              <input
                id="set-date"
                type="date"
                value={nextDate}
                onChange={(e) => setNextDate(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <button type="submit" className="btn-primary">
            Save Preferences
          </button>
        </form>

        <div className="lg:col-span-5 space-y-5">
          <div className="card-surface p-5 space-y-3">
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              Appearance & Local Storage
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All changes are stored locally in your browser (`localStorage`) with zero external
              server calls in Demo Mode.
            </p>
            <button type="button" onClick={toggleTheme} className="w-full btn-secondary text-xs">
              {state.theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" /> Switch to Light Mode
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-violet-600" /> Switch to Dark Mode
                </>
              )}
            </button>
            <button type="button" onClick={handleExport} className="w-full btn-secondary text-xs">
              <Download className="w-4 h-4" /> Export Demo State (JSON)
            </button>
          </div>

          <div className="card-surface p-5 space-y-3 border-amber-500/30">
            <h2 className="font-semibold text-base text-slate-900 dark:text-white">
              Reset Demo Data
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Restore Alex’s initial seeded 90-day ledger, ₹3,000 pocket money, ₹500 prior savings,
              ₹1,250 current expenses, and sample goals.
            </p>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full btn-danger text-xs"
              >
                <RotateCcw className="w-4 h-4" /> Reset Demo Data
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex-1 btn-danger text-xs"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="btn-secondary text-xs"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageMotion>
  )
}
