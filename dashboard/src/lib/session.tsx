import { useQueryClient } from '@tanstack/react-query'
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react'
import { api, ApiError, setAccessToken, setSessionExpiredHandler } from './api.ts'
import type { Profile } from './types.ts'

const STORAGE_KEY = 'time-tracker-session'

type Session = { access_token: string; expires_at: number; user: Profile }
type SessionContext = {
  session: Session | null
  /** true when the last session ended by itself, so the login page can explain why */
  hasExpired: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => void
}

const Context = createContext<SessionContext | null>(null)

const readStoredSession = (): Session | null => {
  try {
    const stored: Session | null = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    return stored && stored.expires_at * 1000 > Date.now() ? stored : null
  } catch {
    return null
  }
}

export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient()
  const [session, setSession] = useState(() => {
    const stored = readStoredSession()
    setAccessToken(stored?.access_token ?? null)
    return stored
  })
  const [hasExpired, setHasExpired] = useState(false)

  const end = useCallback((expired: boolean) => {
    localStorage.removeItem(STORAGE_KEY)
    setAccessToken(null)
    setSession(null)
    setHasExpired(expired)
    queryClient.clear()
  }, [queryClient])

  useEffect(() => {
    setSessionExpiredHandler(() => end(true))
    if (!session) return
    const timer = setTimeout(() => end(true), session.expires_at * 1000 - Date.now())
    return () => clearTimeout(timer)
  }, [session, end])

  const signIn = async (email: string, password: string) => {
    const tokens = await api<Omit<Session, 'user'>>('/auth/login', { method: 'POST', json: { email, password } })
    setAccessToken(tokens.access_token)
    try {
      const user = await api<Profile>('/auth/me')
      // Only a friendlier message: the API refuses employees on every admin route anyway.
      if (user.role === 'employee') throw new ApiError(403, 'This account is for the mobile app. The dashboard is for managers and admins.')
      const next = { ...tokens, user }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setHasExpired(false)
      setSession(next)
    } catch (error) {
      setAccessToken(null)
      throw error
    }
  }

  return <Context value={{ session, hasExpired, signIn, signOut: () => end(false) }}>{children}</Context>
}

export const useSession = () => {
  const context = use(Context)
  if (!context) throw new Error('useSession needs a SessionProvider')
  return context
}
