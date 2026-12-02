import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DEMO_MODE } from './config/mode'
import { FinWiseProvider } from './store/FinWiseContext'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { ThemeProvider } from './hooks/useTheme'
import { AppShell } from './layouts/AppShell'
import { LoadingPanel } from './components/ui'
import { WelcomePage } from './pages/WelcomePage'
import { OnboardingPage } from './pages/OnboardingPage'
import { OverviewPage } from './pages/OverviewPage'
import { TransactionsPage } from './pages/TransactionsPage'
import { MentorPage } from './pages/MentorPage'
import { BudgetsPage } from './pages/BudgetsPage'
import { SavingsPage } from './pages/SavingsPage'
import { PurchaseAdvisorPage } from './pages/PurchaseAdvisorPage'
import { TwinPage } from './pages/TwinPage'
import { MoneyLabPage } from './pages/MoneyLabPage'
import { GroupsPage } from './pages/GroupsPage'
import { AchievementsPage } from './pages/AchievementsPage'
import { SettingsPage } from './pages/SettingsPage'
import { GuardianPage } from './pages/GuardianPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: 1,
    },
  },
})

function DemoRoutes() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/mentor" element={<MentorPage />} />
        <Route path="/budgets" element={<BudgetsPage />} />
        <Route path="/savings" element={<SavingsPage />} />
        <Route path="/purchase" element={<PurchaseAdvisorPage />} />
        <Route path="/twin" element={<TwinPage />} />
        <Route path="/lab" element={<MoneyLabPage />} />
        <Route path="/groups" element={<GroupsPage />} />
        <Route path="/achievements" element={<AchievementsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}

function ProductionRoutes() {
  const { profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-navy-950">
        <div className="w-full max-w-md">
          <LoadingPanel label="Restoring your FinWise session..." />
        </div>
      </div>
    )
  }

  if (!profile) {
    return <WelcomePage />
  }

  const needsOnboarding =
    profile.onboarded === false ||
    (!profile.onboarded && profile.age_range === 'unspecified')

  if (needsOnboarding || !profile.consent) {
    return <OnboardingPage />
  }

  if (profile.role === 'guardian') {
    return (
      <AppShell>
        <Routes>
          <Route path="/" element={<GuardianPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    )
  }

  return <DemoRoutes />
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <FinWiseProvider>
          <BrowserRouter>
            {DEMO_MODE ? (
              <DemoRoutes />
            ) : (
              <AuthProvider>
                <ProductionRoutes />
              </AuthProvider>
            )}
          </BrowserRouter>
        </FinWiseProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}

export default App
