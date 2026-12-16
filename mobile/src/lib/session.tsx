import { useQueryClient } from '@tanstack/react-query'
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react'
import { AppState } from 'react-native'
import { api, setAccessToken, setSessionExpiredHandler } from './api'
import { storage } from './storage'

const STORAGE_KEY = 'session'

type StoredSession = { access_token: string; expires_at: number }
type SessionContext = {
  /** undefined while the stored session is being read */
  isSignedIn: boolean | undefined
  /** true when the last session ended by itself, so the login screen can explain why */
  hasExpired: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => void
}

const Context = createContext<SessionContext | null>(null)

const isExpired = (session: StoredSession) => session.expires_at * 1000 <= Date.now()

const readStoredSession = async (): Promise<StoredSession | null> => {
  try {
    return JSON.parse((await storage.get(STORAGE_KEY)) ?? 'null')
  } catch {
    return null // unreadable: treat as signed out
  }
}

export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<StoredSession | null>()
  const [hasExpired, setHasExpired] = useState(false)

  const end = useCallback((expired: boolean) => {
    setAccessToken(null)
    setSession(null)
    setHasExpired(expired)
    queryClient.clear()
    void storage.remove(STORAGE_KEY)
  }, [queryClient])

  useEffect(() => {
    setSessionExpiredHandler(() => end(true))
    void readStoredSession().then((stored) => {
      if (!stored) return setSession(null)
      if (isExpired(stored)) return end(true)
      setAccessToken(stored.access_token)
      setSession(stored)
    })
  }, [end])

  // Log out the moment the token expires. Timers pause in the background, so check again on return.
  useEffect(() => {
    if (!session) return
    const timer = setTimeout(() => end(true), session.expires_at * 1000 - Date.now())
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && isExpired(session)) end(true)
    })
    return () => {
      clearTimeout(timer)
      subscription.remove()
    }
  }, [session, end])

  const signIn = async (email: string, password: string) => {
    const next = await api<StoredSession>('/auth/login', { method: 'POST', json: { email, password } })
    await storage.set(STORAGE_KEY, JSON.stringify(next))
    setAccessToken(next.access_token)
    setHasExpired(false)
    setSession(next)
  }

  return (
    <Context value={{ isSignedIn: session === undefined ? undefined : session !== null, hasExpired, signIn, signOut: () => end(false) }}>
      {children}
    </Context>
  )
}

export const useSession = () => {
  const session = use(Context)
  if (!session) throw new Error('useSession needs a SessionProvider')
  return session
}
