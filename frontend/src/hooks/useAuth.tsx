import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, getStoredToken, setStoredToken } from '../services/api'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { ProfileUpdatePayload, Role, UserProfile } from '../types/api'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null

interface AuthContextValue {
  profile: UserProfile | null
  loading: boolean
  error: string | null
  supabaseConfigured: boolean
  startDemoSession: (role: Role) => Promise<void>
  signInWithSupabase: (email: string, password: string) => Promise<void>
  signUpWithSupabase: (email: string, password: string) => Promise<string>
  updateProfile: (payload: ProfileUpdatePayload) => Promise<UserProfile>
  refreshProfile: () => Promise<void>
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState<boolean>(Boolean(getStoredToken()))
  const [error, setError] = useState<string | null>(null)

  const refreshProfile = useCallback(async () => {
    const token = getStoredToken()
    if (!token) {
      setProfile(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const me = await api.getProfile()
      setProfile(me)
    } catch (err) {
      setStoredToken(null)
      setProfile(null)
      setError(err instanceof Error ? err.message : 'Session expired')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshProfile()
  }, [refreshProfile])

  useEffect(() => {
    const onUnauthorized = () => {
      setStoredToken(null)
      setProfile(null)
      queryClient.clear()
    }
    window.addEventListener('finwise:unauthorized', onUnauthorized)
    return () => window.removeEventListener('finwise:unauthorized', onUnauthorized)
  }, [queryClient])

  const startDemoSession = async (role: Role) => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.startDemo(role)
      setStoredToken(res.access_token)
      const me = await api.getProfile()
      queryClient.clear()
      setProfile(me)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start demo session')
    } finally {
      setLoading(false)
    }
  }

  const signInWithSupabase = async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase auth is not configured')
    setLoading(true)
    setError(null)
    try {
      const { data, error: authErr } = await supabase.auth.signInWithPassword({ email, password })
      if (authErr || !data.session) throw new Error(authErr?.message ?? 'Sign in failed')
      setStoredToken(data.session.access_token)
      const me = await api.getProfile()
      queryClient.clear()
      setProfile(me)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const signUpWithSupabase = async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase auth is not configured')
    const { data, error: authErr } = await supabase.auth.signUp({ email, password })
    if (authErr) throw new Error(authErr.message)
    if (data.session) {
      setStoredToken(data.session.access_token)
      const me = await api.getProfile()
      queryClient.clear()
      setProfile(me)
      return 'Account created and signed in.'
    }
    return 'Check your email to confirm your account.'
  }

  const updateProfile = async (payload: ProfileUpdatePayload) => {
    const updated = await api.updateProfile(payload)
    setProfile(updated)
    queryClient.invalidateQueries()
    return updated
  }

  const signOut = () => {
    if (supabase) {
      void supabase.auth.signOut()
    }
    setStoredToken(null)
    setProfile(null)
    setError(null)
    queryClient.clear()
  }

  return (
    <AuthContext.Provider
      value={{
        profile,
        loading,
        error,
        supabaseConfigured: Boolean(supabase),
        startDemoSession,
        signInWithSupabase,
        signUpWithSupabase,
        updateProfile,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
