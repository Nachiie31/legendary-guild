import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './lib/supabase'

export type Profile = { id: string; email: string; name: string; role: 'pending' | 'admin' | 'rejected' | 'super_admin'; created_at: string }
type Auth = { loading: boolean; profile: Profile | null; isAdmin: boolean; isSuper: boolean; signedIn: boolean; problem: string }

const AuthContext = createContext<Auth>({ loading: true, profile: null, isAdmin: false, isSuper: false, signedIn: false, problem: '' })
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loadedFor, setLoadedFor] = useState<string | null>(null)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  const load = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase.from('profiles').select().eq('id', userId).maybeSingle()
    setProblem(error ? error.message : data ? '' : 'There is no profile row for this account.')
    setProfile(data)
    setLoadedFor(userId)
  }, [userId])

  // Re-checked now and then, so an approval shows up without logging in again.
  useEffect(() => {
    load()
    const id = setInterval(load, 20000)
    return () => clearInterval(id)
  }, [load])

  const current = userId && profile?.id === userId ? profile : null
  return (
    <AuthContext.Provider value={{
      loading: userId === undefined || (userId !== null && loadedFor !== userId),
      profile: current,
      signedIn: Boolean(userId),
      problem,
      isAdmin: current?.role === 'admin' || current?.role === 'super_admin',
      isSuper: current?.role === 'super_admin',
    }}>
      {children}
    </AuthContext.Provider>
  )
}
