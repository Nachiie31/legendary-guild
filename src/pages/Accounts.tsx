import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth, type Profile } from '../auth'
import { supabase } from '../lib/supabase'

export default function Accounts() {
  const { loading, isSuper } = useAuth()
  const [accounts, setAccounts] = useState<Profile[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('profiles').select().order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setAccounts(data)
  }, [])
  useEffect(() => { if (isSuper) load() }, [isSuper, load])

  if (loading) return <p>Loading…</p>
  if (!isSuper) return <Navigate to="/" replace />

  async function setRole(id: string, role: Profile['role']) {
    const { data, error } = await supabase.from('profiles').update({ role }).eq('id', id).select()
    setError(error?.message ?? (data?.length ? '' : 'The change was not allowed.'))
    await load()
  }

  const order = { pending: 0, admin: 1, super_admin: 2, rejected: 3 }
  return (
    <>
      <h1>Accounts</h1>
      {error && <p className="error banner" role="alert">{error}</p>}
      {[...accounts].sort((a, b) => order[a.role] - order[b.role]).map((a) => (
        <article className="card account" key={a.id}>
          <div>
            <strong>{a.name || a.email}</strong>
            <div className="muted">{a.email}</div>
          </div>
          <span className={a.role === 'pending' || a.role === 'rejected' ? 'pill dead' : 'pill'}>
            {a.role.replace('_', ' ').toUpperCase()}
          </span>
          {a.role !== 'super_admin' && (
            <div className="actions">
              {a.role !== 'admin' && <button onClick={() => setRole(a.id, 'admin')}>Approve</button>}
              {a.role === 'pending' && <button className="danger" onClick={() => setRole(a.id, 'rejected')}>Reject</button>}
              {a.role === 'admin' && <button className="danger" onClick={() => setRole(a.id, 'rejected')}>Remove access</button>}
            </div>
          )}
        </article>
      ))}
    </>
  )
}
