import { useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import {
  Bot,
  Compass,
  GraduationCap,
  Lock,
  Moon,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import { AlertBanner } from '../components/ui'

export function WelcomePage() {
  const { startDemoSession, supabaseConfigured, signInWithSupabase, signUpWithSupabase, error, loading } =
    useAuth()
  const { theme, toggleTheme } = useTheme()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [authNotice, setAuthNotice] = useState<string | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)

  const handleSupabaseSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setAuthError(null)
    setAuthNotice(null)
    try {
      if (authMode === 'signin') {
        await signInWithSupabase(email, password)
      } else {
        const msg = await signUpWithSupabase(email, password)
        setAuthNotice(msg)
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication error')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-navy-800 flex items-center justify-center text-white shadow-glow">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display font-bold text-lg text-slate-900 dark:text-white">
              FinWise AI
            </span>
            <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-medium">
              Student Edition
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle color theme"
          className="btn-secondary py-2 px-3 text-xs"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="lg:col-span-7 space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-700 dark:text-violet-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Built for students · Integer-paise accuracy · Privacy first
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
            Your first personal{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-violet-500">
              finance mentor
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
            Master pocket money, plan savings goals, test big purchases with a financial digital twin,
            and learn money skills with a safe, grounded mentor—without bank links or ads.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {[
              {
                icon: PiggyBank,
                title: 'Smart Allowance',
                desc: 'Track every rupee and reserve savings safely.',
              },
              {
                icon: Bot,
                title: 'Grounded Mentor',
                desc: 'English, Hindi & Hinglish guidance with citations.',
              },
              {
                icon: GraduationCap,
                title: 'Money Lab',
                desc: 'Quizzes, fraud safety & compound simulations.',
              },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="card-surface p-4">
                  <Icon className="w-5 h-5 text-emerald-500 mb-2" />
                  <h2 className="font-semibold text-sm text-slate-900 dark:text-white">
                    {item.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{item.desc}</p>
                </div>
              )
            })}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.08 }}
          className="lg:col-span-5"
        >
          <div className="card-surface p-6 sm:p-8 space-y-5 shadow-xl">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Start Practicing Today
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Launch an isolated local demo profile or sign in to a connected account.
              </p>
            </div>

            {(error || authError) && (
              <AlertBanner kind="error" message={authError ?? error ?? ''} />
            )}
            {authNotice && <AlertBanner kind="success" message={authNotice} />}

            <div className="space-y-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => void startDemoSession('student')}
                className="w-full btn-primary py-3 text-base justify-between"
              >
                <span className="flex items-center gap-2.5">
                  <GraduationCap className="w-5 h-5" />
                  Start Student Demo
                </span>
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-md">Instant</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => void startDemoSession('guardian')}
                className="w-full btn-secondary py-3 justify-between"
              >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-violet-500" />
                  Start Guardian Demo
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">Invite link</span>
              </button>
            </div>

            {supabaseConfigured && (
              <form onSubmit={handleSupabaseSubmit} className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <span>{authMode === 'signin' ? 'Email Sign In' : 'Create Account'}</span>
                  <button
                    type="button"
                    onClick={() => setAuthMode((m) => (m === 'signin' ? 'signup' : 'signin'))}
                    className="text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    {authMode === 'signin' ? 'Need an account?' : 'Have an account?'}
                  </button>
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.edu"
                  className="input-field"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="input-field"
                />
                <button type="submit" disabled={loading} className="w-full btn-accent">
                  {authMode === 'signin' ? 'Sign In' : 'Sign Up'}
                </button>
              </form>
            )}

            <div className="flex items-start gap-2.5 pt-2 text-xs text-slate-500 dark:text-slate-400">
              <Lock className="w-4 h-4 shrink-0 text-emerald-500 mt-0.5" />
              <span>
                No bank connections, payment cards, or ad trackers. You can export or delete your
                account data at any time.
              </span>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  )
}
