import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authService } from '../api/services'
import { tokenStore } from '../api/client'
import type { AdminProfile, AuthChallenge, Permission } from '../api/types'
import { hasPermission } from '../lib/permissions'

interface AuthContextValue {
  user: AdminProfile | null
  booting: boolean
  /** Password step: returns the challenge the OTP step needs. */
  startLogin: (phone: string, password: string) => Promise<AuthChallenge>
  verifyOtp: (challengeId: string, code: string, remember: boolean) => Promise<void>
  resendOtp: (challengeId: string) => Promise<AuthChallenge>
  logout: () => Promise<void>
  can: (permission: Permission) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminProfile | null>(null)
  const [booting, setBooting] = useState(true)

  useEffect(() => {
    let cancelled = false
    const token = tokenStore.get()
    if (!token) {
      setBooting(false)
      return
    }
    authService
      .me()
      .then((profile) => {
        if (!cancelled) setUser(profile)
      })
      .catch(() => {
        tokenStore.clear()
      })
      .finally(() => {
        if (!cancelled) setBooting(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const startLogin = useCallback(
    (phone: string, password: string) => authService.startLogin(phone, password),
    [],
  )

  const verifyOtp = useCallback(
    async (challengeId: string, code: string, remember: boolean) => {
      const session = await authService.verifyOtp(challengeId, code)
      tokenStore.set(session.token, remember)
      setUser(session.user)
    },
    [],
  )

  const resendOtp = useCallback(
    (challengeId: string) => authService.resendOtp(challengeId),
    [],
  )

  const logout = useCallback(async () => {
    await authService.logout()
    setUser(null)
  }, [])

  const can = useCallback((permission: Permission) => hasPermission(user?.role, permission), [user])

  const value = useMemo(
    () => ({ user, booting, startLogin, verifyOtp, resendOtp, logout, can }),
    [user, booting, startLogin, verifyOtp, resendOtp, logout, can],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
