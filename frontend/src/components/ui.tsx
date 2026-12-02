import { motion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}

export function PageMotion({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'emerald',
}: {
  label: string
  value: string
  hint?: string
  icon?: ReactNode
  tone?: 'emerald' | 'navy' | 'purple' | 'amber' | 'rose'
}) {
  const toneClasses = {
    emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    navy: 'bg-slate-900/10 dark:bg-slate-400/10 text-slate-700 dark:text-slate-300 border-slate-500/20',
    purple: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  }[tone]

  return (
    <div className="card-interactive p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {value}
          </p>
          {hint && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
          )}
        </div>
        {icon && (
          <div className={`p-2.5 rounded-xl border ${toneClasses}`}>{icon}</div>
        )}
      </div>
    </div>
  )
}

export function AlertBanner({
  kind = 'info',
  title,
  message,
  onDismiss,
}: {
  kind?: 'info' | 'success' | 'error' | 'warning'
  title?: string
  message: string
  onDismiss?: () => void
}) {
  const styles = {
    info: 'bg-slate-100 dark:bg-navy-850 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200',
    success: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200',
    error: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-900 dark:text-rose-200',
    warning: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200',
  }[kind]

  const Icon = kind === 'success' ? CheckCircle2 : kind === 'error' ? AlertCircle : Info

  return (
    <div
      role="status"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${styles}`}
    >
      <Icon className="w-4 h-4 mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <p className="break-words">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-medium underline opacity-80 hover:opacity-100"
        >
          Dismiss
        </button>
      )}
    </div>
  )
}

export function LoadingPanel({ label = 'Loading your records...' }: { label?: string }) {
  return (
    <div className="card-surface p-10 flex flex-col items-center justify-center text-center gap-3">
      <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
      <p className="text-sm text-slate-600 dark:text-slate-400">{label}</p>
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="card-surface p-10 text-center flex flex-col items-center justify-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
