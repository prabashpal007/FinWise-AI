import type {
  AllowanceSchedule,
  BudgetPlan,
  ClassificationResult,
  DashboardSummary,
  DemoAuthResponse,
  DigitalTwinResult,
  DigitalTwinScenario,
  GroupDetail,
  GroupSummary,
  GuardianLinkItem,
  LabSimulationResult,
  LearningOverview,
  MentorResponse,
  PredictionsResponse,
  Priority,
  ProfileUpdatePayload,
  PurchaseAdvice,
  QuizGradeResult,
  Role,
  SavingsGoal,
  StudentChallenge,
  TransactionPayload,
  TransactionRecord,
  TransactionsPage,
  UserProfile,
  VoiceExtractResponse,
} from '../types/api'

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
const TOKEN_KEY = 'finwise:token'

export class ApiError extends Error {
  status: number
  detail: string

  constructor(status: number, detail: string) {
    super(detail)
    this.status = status
    this.detail = detail
  }
}

export function getStoredToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY) ?? localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token: string | null) {
  if (!token) {
    sessionStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(TOKEN_KEY)
    return
  }
  sessionStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(TOKEN_KEY, token)
}

async function request<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; isFormData?: boolean } = {},
): Promise<T> {
  const token = getStoredToken()
  const headers = new Headers(options.headers)
  if (!options.isFormData && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (!options.skipAuth && token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(`${API_BASE}/api/v1${path}`, {
    ...options,
    headers,
  })

  if (res.status === 204) {
    return undefined as T
  }

  const contentType = res.headers.get('content-type') ?? ''
  const isJson = contentType.includes('application/json')
  const payload = isJson ? await res.json().catch(() => null) : await res.text()

  if (!res.ok) {
    const detail =
      (payload && typeof payload === 'object' && 'detail' in payload && String(payload.detail)) ||
      `Request failed (${res.status})`
    if (res.status === 401) {
      window.dispatchEvent(new CustomEvent('finwise:unauthorized'))
    }
    throw new ApiError(res.status, detail)
  }

  return payload as T
}

export const api = {
  startDemo(role: Role = 'student'): Promise<DemoAuthResponse> {
    return request<DemoAuthResponse>(`/auth/demo?role=${role}`, {
      method: 'POST',
      skipAuth: true,
    })
  },

  getProfile(): Promise<UserProfile> {
    return request<UserProfile>('/profile')
  },

  updateProfile(data: ProfileUpdatePayload): Promise<UserProfile> {
    return request<UserProfile>('/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  getDashboard(start?: string, end?: string): Promise<DashboardSummary> {
    const params = new URLSearchParams()
    if (start) params.set('start', start)
    if (end) params.set('end', end)
    const qs = params.toString()
    return request<DashboardSummary>(`/dashboard${qs ? `?${qs}` : ''}`)
  },

  getCategories(): Promise<string[]> {
    return request<string[]>('/categories')
  },

  addCategory(name: string): Promise<{ name: string }> {
    return request<{ name: string }>('/categories', {
      method: 'POST',
      body: JSON.stringify({ name }),
    })
  },

  deleteCategory(name: string): Promise<void> {
    return request<void>(`/categories/${encodeURIComponent(name)}`, {
      method: 'DELETE',
    })
  },

  getTransactions(params: {
    q?: string
    category?: string
    kind?: 'income' | 'expense' | ''
    start?: string
    end?: string
    limit?: number
    offset?: number
  } = {}): Promise<TransactionsPage> {
    const query = new URLSearchParams()
    if (params.q) query.set('q', params.q)
    if (params.category) query.set('category', params.category)
    if (params.kind) query.set('kind', params.kind)
    if (params.start) query.set('start', params.start)
    if (params.end) query.set('end', params.end)
    if (params.limit) query.set('limit', String(params.limit))
    if (params.offset !== undefined) query.set('offset', String(params.offset))
    const qs = query.toString()
    return request<TransactionsPage>(`/transactions${qs ? `?${qs}` : ''}`)
  },

  createTransaction(
    data: TransactionPayload,
    confirmDuplicate = false,
  ): Promise<TransactionRecord> {
    const qs = confirmDuplicate ? '?confirm_duplicate=true' : ''
    return request<TransactionRecord>(`/transactions${qs}`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  updateTransaction(id: string, data: TransactionPayload): Promise<TransactionRecord> {
    return request<TransactionRecord>(`/transactions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  },

  deleteTransaction(id: string): Promise<void> {
    return request<void>(`/transactions/${id}`, { method: 'DELETE' })
  },

  applyRecurring(): Promise<{ created: number }> {
    return request<{ created: number }>('/transactions/recurring', { method: 'POST' })
  },

  async exportTransactionsCsv(): Promise<string> {
    return request<string>('/transactions/export')
  },

  importTransactionsCsv(
    csv: string,
    confirm: boolean,
  ): Promise<{ items: TransactionPayload[]; duplicates: number; saved: number }> {
    return request('/transactions/import', {
      method: 'POST',
      body: JSON.stringify({ csv, confirm }),
    })
  },

  getAllowance(): Promise<AllowanceSchedule | null> {
    return request<AllowanceSchedule | null>('/allowances')
  },

  saveAllowance(data: AllowanceSchedule): Promise<AllowanceSchedule> {
    return request<AllowanceSchedule>('/allowances', {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  getBudgets(): Promise<BudgetPlan> {
    return request<BudgetPlan>('/budgets')
  },

  saveBudgets(limits: Record<string, number>): Promise<BudgetPlan> {
    return request<BudgetPlan>('/budgets', {
      method: 'PUT',
      body: JSON.stringify({ limits }),
    })
  },

  getSavingsGoals(): Promise<SavingsGoal[]> {
    return request<SavingsGoal[]>('/savings')
  },

  createSavingsGoal(data: {
    name: string
    target_minor: number
    target_date: string
    priority: Priority
    icon: string
  }): Promise<SavingsGoal> {
    return request<SavingsGoal>('/savings', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  allocateToGoal(id: string, amount_minor: number): Promise<SavingsGoal> {
    return request<SavingsGoal>(`/savings/${id}/allocate`, {
      method: 'POST',
      body: JSON.stringify({ amount_minor }),
    })
  },

  deleteSavingsGoal(id: string): Promise<void> {
    return request<void>(`/savings/${id}`, { method: 'DELETE' })
  },

  evaluatePurchase(data: {
    name: string
    price_minor: number
    need: 'need' | 'want' | 'uncertain'
  }): Promise<PurchaseAdvice> {
    return request<PurchaseAdvice>('/purchase', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  askMentor(
    question: string,
    language: 'en' | 'hi' | 'hinglish',
    shareWithProvider: boolean,
  ): Promise<MentorResponse> {
    return request<MentorResponse>('/mentor', {
      method: 'POST',
      body: JSON.stringify({
        question,
        language,
        share_with_provider: shareWithProvider,
      }),
    })
  },

  extractVoiceText(text: string): Promise<VoiceExtractResponse> {
    return request<VoiceExtractResponse>('/voice/extract', {
      method: 'POST',
      body: JSON.stringify({ text }),
    })
  },

  transcribeVoiceAudio(file: File, shareWithProvider: boolean): Promise<VoiceExtractResponse> {
    const form = new FormData()
    form.append('file', file)
    form.append('share_with_provider', String(shareWithProvider))
    return request<VoiceExtractResponse>('/voice/transcribe', {
      method: 'POST',
      body: form,
      isFormData: true,
    })
  },

  getPredictions(): Promise<PredictionsResponse> {
    return request<PredictionsResponse>('/predictions')
  },

  classifyExpense(text: string): Promise<ClassificationResult> {
    return request<ClassificationResult>('/predictions/classify', {
      method: 'POST',
      body: JSON.stringify({ text }),
    })
  },

  dismissAlert(transactionId: string): Promise<{ dismissed: boolean }> {
    return request<{ dismissed: boolean }>(`/predictions/alerts/${transactionId}/dismiss`, {
      method: 'POST',
    })
  },

  runDigitalTwin(scenario: DigitalTwinScenario): Promise<DigitalTwinResult> {
    return request<DigitalTwinResult>('/simulations/twin', {
      method: 'POST',
      body: JSON.stringify(scenario),
    })
  },

  getLearning(): Promise<LearningOverview> {
    return request<LearningOverview>('/learning')
  },

  submitQuiz(lessonId: string, choice: number): Promise<QuizGradeResult> {
    return request<QuizGradeResult>(`/quizzes/${lessonId}`, {
      method: 'POST',
      body: JSON.stringify({ choice }),
    })
  },

  runLab(params: {
    mode: 'simple' | 'compound' | 'inflation' | 'diversification' | 'emergency' | 'budget'
    principal_minor: number
    rate_percent: number
    years: number
    monthly_minor: number
  }): Promise<LabSimulationResult> {
    return request<LabSimulationResult>('/simulations/lab', {
      method: 'POST',
      body: JSON.stringify(params),
    })
  },

  getChallenges(): Promise<StudentChallenge[]> {
    return request<StudentChallenge[]>('/challenges')
  },

  getGroups(): Promise<GroupSummary[]> {
    return request<GroupSummary[]>('/groups')
  },

  createGroup(name: string, members: string[]): Promise<GroupDetail> {
    return request<GroupDetail>('/groups', {
      method: 'POST',
      body: JSON.stringify({ name, members }),
    })
  },

  getGroupDetail(id: string): Promise<GroupDetail> {
    return request<GroupDetail>(`/groups/${id}`)
  },

  addGroupMember(id: string, name: string): Promise<GroupDetail> {
    return request<GroupDetail>(`/groups/${id}/members`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    })
  },

  addGroupExpense(
    id: string,
    data: {
      description: string
      amount_minor: number
      payer_id: string
      method: 'equal' | 'percentage' | 'custom'
      shares: Record<string, number>
    },
  ): Promise<GroupDetail> {
    return request<GroupDetail>(`/groups/${id}/expenses`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  getGuardianLinks(): Promise<GuardianLinkItem[]> {
    return request<GuardianLinkItem[]>('/guardian/links')
  },

  createGuardianInvite(perms: {
    summary: boolean
    challenges: boolean
    allowance: boolean
  }): Promise<GuardianLinkItem> {
    return request<GuardianLinkItem>('/guardian/invites', {
      method: 'POST',
      body: JSON.stringify(perms),
    })
  },

  acceptGuardianInvite(code: string): Promise<{ linked: boolean }> {
    return request<{ linked: boolean }>('/guardian/accept', {
      method: 'POST',
      body: JSON.stringify({ code }),
    })
  },

  updateGuardianLink(
    id: string,
    perms: { summary: boolean; challenges: boolean; allowance: boolean },
  ): Promise<GuardianLinkItem> {
    return request<GuardianLinkItem>(`/guardian/links/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(perms),
    })
  },

  revokeGuardianLink(id: string): Promise<{ revoked: boolean }> {
    return request<{ revoked: boolean }>(`/guardian/links/${id}`, { method: 'DELETE' })
  },

  getGuardianSummary(
    id: string,
  ): Promise<{ allocated_minor: number; weekly_budget_minor: number }> {
    return request(`/guardian/links/${id}/summary`)
  },

  createGuardianChallenge(id: string, title: string): Promise<{ title: string }> {
    return request(`/guardian/links/${id}/challenges`, {
      method: 'POST',
      body: JSON.stringify({ title }),
    })
  },

  setGuardianAllowance(id: string, schedule: AllowanceSchedule): Promise<AllowanceSchedule> {
    return request(`/guardian/links/${id}/allowance`, {
      method: 'PUT',
      body: JSON.stringify(schedule),
    })
  },

  exportAccountData(): Promise<{ version: number; data: Record<string, unknown[]> }> {
    return request('/account/export')
  },

  deleteAccount(): Promise<void> {
    return request<void>('/account?confirm=true', { method: 'DELETE' })
  },
}
