import { useCallback, useEffect, useRef, useState } from 'react'
import { BOSSES } from '../bosses'
import { supabase } from '../lib/supabase'
import { countdown, fmt } from '../lib/time'

export default function Timers() {
  const [kills, setKills] = useState<Record<string, string>>({})
  const [now, setNow] = useState(Date.now())
  const [error, setError] = useState('')
  const [asking, setAsking] = useState<{ action: 'kill' | 'reset'; id: string; name: string } | null>(null)
  const modal = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (asking) modal.current?.showModal()
    else modal.current?.close()
  }, [asking])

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

  async function markKilled(id: string) {
    const { error } = await supabase.from('boss_status').upsert({ boss_id: id, killed_at: new Date().toISOString() })
    if (error) return setError(error.message)
    setNow(Date.now())
    await load()
  }

  async function reset(id: string) {
    const { error } = await supabase.from('boss_status').delete().eq('boss_id', id)
    if (error) return setError(error.message)
    await load()
  }

  function confirmAction() {
    if (!asking) return
    setAsking(null)
    if (asking.action === 'kill') markKilled(asking.id)
    else reset(asking.id)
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
              <button disabled={dead} onClick={() => setAsking({ action: 'kill', id: b.id, name: b.name })}>Killed</button>
              <button className="ghost" disabled={!dead} onClick={() => setAsking({ action: 'reset', id: b.id, name: b.name })}>Reset</button>
            </div>
          </div>
        )
      })}
      <dialog ref={modal} className="modal" onClose={() => setAsking(null)}>
        <h2>{asking?.action === 'kill' ? 'Boss killed?' : 'Reset timer?'}</h2>
        <p>
          <strong>{asking?.name}</strong>
          {asking?.action === 'kill' ? ' will be marked as killed and the countdown will start.' : ' will go back to ALIVE.'}
        </p>
        <div className="actions">
          <button className="ghost" onClick={() => setAsking(null)}>Cancel</button>
          <button onClick={confirmAction}>{asking?.action === 'kill' ? 'Killed' : 'Reset'}</button>
        </div>
      </dialog>
    </section>
  )
}
