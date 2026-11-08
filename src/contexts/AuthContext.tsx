import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import {
  endSession,
  registerAccess,
  restoreSession,
  signInWithPassword,
  type RegisterAccessInput,
} from '@/services/auth'
import type { AuthStatus, User } from '@/types'

export interface AuthContextValue {
  status: AuthStatus
  user: User | null
  signIn: (email: string, password: string) => Promise<User>
  signUp: (input: RegisterAccessInput) => Promise<void>
  signOut: () => void
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)

interface AuthProviderProps {
  children: React.ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [status, setStatus] = useState<AuthStatus>('idle')
  const [user, setUser] = useState<User | null>(null)

  // Restaura a sessão antes de liberar as rotas protegidas.
  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    void restoreSession().then((restored) => {
      if (cancelled) return
      setUser(restored)
      setStatus(restored ? 'authenticated' : 'unauthenticated')
    })
    return () => {
      cancelled = true
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string): Promise<User> => {
    const signedIn = await signInWithPassword(email, password)
    setUser(signedIn)
    setStatus('authenticated')
    return signedIn
  }, [])

  const signUp = useCallback(async (input: RegisterAccessInput): Promise<void> => {
    await registerAccess(input)
  }, [])

  const signOut = useCallback((): void => {
    endSession()
    setUser(null)
    setStatus('unauthenticated')
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, signIn, signUp, signOut }),
    [status, user, signIn, signUp, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
