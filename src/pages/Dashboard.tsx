import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { BOSSES } from '../bosses'
import { supabase } from '../lib/supabase'
import { fmt } from '../lib/time'

type Stats = { active: number; total: number; points: number; expiring: string[]; alive: number; event: string; pending: number }

/** Home page for logged-in admins. */
export default function Dashboard() {
  const { profile, isSuper } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      const now = Date.now()
      const [perks, kills, events, pending] = await Promise.all([
        supabase.from('perk_members').select(),
        supabase.from('boss_status').select(),
        supabase.from('events').select().gte('starts_at', new Date(now).toISOString()).order('starts_at').limit(1),
        supabase.from('profiles').select('id').eq('role', 'pending'),
      ])
      const failed = perks.error ?? kills.error ?? events.error ?? pending.error
      if (failed) return setError(failed.message)
      const active = perks.data!.filter((m) => m.perk_expires_at && Date.parse(m.perk_expires_at) > now)
      const dead = BOSSES.filter((b) =>
        kills.data!.some((k) => k.boss_id === b.id && Date.parse(k.killed_at) + b.hours * 3600000 > now))
      const next = events.data![0]
      setStats({
        active: active.length,
        total: perks.data!.length,
        points: active.reduce((sum, m) => sum + (m.perk_points ?? 0), 0),
        expiring: active.filter((m) => Date.parse(m.perk_expires_at) - now < 86400000).map((m) => m.name),
        alive: BOSSES.length - dead.length,
        event: next ? `${next.title} · ${fmt(next.starts_at)}` : 'Nothing scheduled',
        pending: pending.data!.length,
      })
    }
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [])

  return (
    <>
      <section className="welcome">
        <img src="/badge.png" alt="Legendary Guild badge" />
        <div>
          <h1>Welcome back, {profile?.name || profile?.email}</h1>
          <p className="muted">{isSuper ? 'Super admin' : 'Guild admin'}</p>
        </div>
      </section>
      {error && <p className="error banner" role="alert">{error}</p>}
      {stats && (
        <div className="stats">
          <Link className="card" to="/perks"><span>Active perks</span><b>{stats.active} / {stats.total}</b></Link>
          <Link className="card" to="/perks"><span>Guild points on active perks</span><b>{stats.points}</b></Link>
          <Link className="card" to="/boss-hunt"><span>Bosses alive</span><b>{stats.alive} / {BOSSES.length}</b></Link>
          <Link className="card" to="/events"><span>Next event</span><em>{stats.event}</em></Link>
          {isSuper && <Link className="card" to="/accounts"><span>Waiting for approval</span><b>{stats.pending}</b></Link>}
        </div>
      )}
      {stats && stats.expiring.length > 0 && (
        <p className="card">Perks ending within 24 hours: <strong>{stats.expiring.join(', ')}</strong></p>
      )}
    </>
  )
}
