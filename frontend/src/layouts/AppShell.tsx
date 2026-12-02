import { useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Activity,
  Bot,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Compass,
  FlaskConical,
  LayoutDashboard,
  Menu,
  Moon,
  PiggyBank,
  Receipt,
  Settings,
  ShoppingBag,
  Sun,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { useFinWise } from '../store/FinWiseContext'

export const DEMO_NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: Receipt },
  { to: '/mentor', label: 'AI Mentor', icon: Bot },
  { to: '/budgets', label: 'Budget Planner', icon: Calculator },
  { to: '/savings', label: 'Savings Goals', icon: PiggyBank },
  { to: '/purchase', label: 'Purchase Advisor', icon: ShoppingBag },
  { to: '/twin', label: 'Financial Digital Twin', icon: Activity },
  { to: '/lab', label: 'Money Lab', icon: FlaskConical },
  { to: '/groups', label: 'Expense Splitter', icon: Users },
  { to: '/achievements', label: 'Achievements', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const MOBILE_PRIMARY_NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/transactions', label: 'Ledger', icon: Receipt },
  { to: '/mentor', label: 'Mentor', icon: Bot },
  { to: '/savings', label: 'Goals', icon: PiggyBank },
]

export function AppShell({ children }: { children: ReactNode }) {
  const { demoMode, state, toggleTheme, level, xp } = useFinWise()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav aria-label="Primary" className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
      {DEMO_NAV_ITEMS.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            title={isCollapsed ? item.label : undefined}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center ${isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'} py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-850'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-navy-950 pb-16 lg:pb-0">
      {/* Collapsible Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-white dark:bg-navy-900 border-r border-slate-200/80 dark:border-slate-800/80 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="px-4 py-4 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-navy-800 flex items-center justify-center text-white shadow-glow shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="font-display font-bold text-base text-slate-900 dark:text-white leading-tight truncate">
                  FinWise AI
                </p>
                <span className="inline-block mt-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/20">
                  {demoMode ? 'Demo Mode' : 'Connected'}
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {renderNavLinks(collapsed)}

        <div className="p-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2">
          {!collapsed && (
            <div className="px-3 py-2 rounded-xl bg-slate-100/80 dark:bg-navy-850/90 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {state.profile.name} · Age {state.profile.age}
                </p>
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Lvl {level}
                </span>
              </div>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                {xp} XP · {state.profile.language}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="w-full btn-secondary py-2 px-3 text-xs"
          >
            {state.theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                {!collapsed && <span>Light Mode</span>}
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                {!collapsed && <span>Dark Mode</span>}
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer for all 11 routes */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-navy-900 h-full shadow-2xl flex flex-col">
            <div className="px-4 py-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-emerald-500" />
                <span className="font-display font-bold">FinWise AI</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-300">
                  Demo Mode
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 rounded-lg text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavLinks(false)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white/95 dark:bg-navy-900/95 backdrop-blur border-b border-slate-200/80 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-emerald-500" />
            <span className="font-display font-bold text-slate-900 dark:text-white">
              FinWise AI
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-300">
              Demo
            </span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          >
            {state.theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-violet-600" />
            )}
          </button>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-navy-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 h-16"
      >
        {MOBILE_PRIMARY_NAV.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400"
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>
    </div>
  )
}
