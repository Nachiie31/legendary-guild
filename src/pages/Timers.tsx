import { useCallback, useEffect, useState } from 'react'
import { BOSSES } from '../bosses'
import { supabase } from '../lib/supabase'
import { countdown, fmt } from '../lib/time'

export default function Timers() {
  const [kills, setKills] = useState<Record<string, string>>({})
  const [now, setNow] = useState(Date.now())
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('boss_status').select()
    if (error) return setError(error.message)
    setError('')
    setKills(Object.fromEntries(data.map((r) => [r.boss_id, r.killed_at])))
  }, [])

  useEffect(() => {
    load()
    const tick = setInterval(() => setNow(Date.now()), 1000)
    const refresh = setInterval(load, 15000) // picks up clicks made by other people
    return () => { clearInterval(tick); clearInterval(refresh) }
  }, [load])

  async function markKilled(id: string, name: string) {
    if (!confirm(`Mark ${name} as killed now?`)) return
    const { error } = await supabase.from('boss_status').upsert({ boss_id: id, killed_at: new Date().toISOString() })
    if (error) return setError(error.message)
    setNow(Date.now())
    await load()
  }

  async function reset(id: string, name: string) {
    if (!confirm(`Reset ${name} back to ALIVE?`)) return
    const { error } = await supabase.from('boss_status').delete().eq('boss_id', id)
    if (error) return setError(error.message)
    await load()
  }

  return (
    <section className="card stack no-print">
      <h2>Boss respawn timers</h2>
      {error && <p className="error banner" role="alert">{error}</p>}
      {BOSSES.map((b) => {
        const spawn = kills[b.id] ? Date.parse(kills[b.id]) + b.hours * 3600000 : 0
        const dead = spawn > now
        return (
          <div className="boss" key={b.id}>
            <strong>{b.name}</strong>
            <span className="muted">{b.map}</span>
            <span className="muted">Every {b.hours}h</span>
            <span className={dead ? 'pill dead' : 'pill'}>{dead ? 'KILLED' : 'ALIVE'}</span>
            <span className="timer" title={dead ? `Spawns ${fmt(spawn)}` : undefined}>
              {dead ? countdown(spawn - now) : '--:--:--'}
            </span>
            <div className="actions">
              <button disabled={dead} onClick={() => markKilled(b.id, b.name)}>Killed</button>
              <button className="ghost" disabled={!dead} onClick={() => reset(b.id, b.name)}>Reset</button>
            </div>
          </div>
        )
      })}
    </section>
  )
}
