import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { check, supabase } from '../lib/supabase'
import { useAuth } from '../auth'
import { fmt, toLocalInput } from '../lib/time'
import './Perks.css'

type PerkMember = {
  id: string
  name: string
  date_joined: string
  perk_given_at: string | null
  perk_expires_at: string | null
  perk_points: number | null
  class: string | null
}
type Ask = { action: 'give' | 'deactivate' | 'remove'; member: PerkMember }

// Edit this list to add or rename classes.
const CLASSES = ['Shaman/FS', 'Shaman/Hitter', 'Swordsman', 'Brawler/Setter', 'Brawler/Hitter', 'Archer/Setter', 'Archer/Hitter']
const classOptions = CLASSES.map((c) => <option key={c} value={c}>{c}</option>)

const WEEK = 7 * 24 * 60 * 60 * 1000
const today = () => toLocalInput(new Date()).slice(0, 10)

const TEXT = {
  give: { title: 'Give perks?', body: 'gets perks for exactly 1 week, starting now.', button: 'Give perks' },
  deactivate: { title: 'Deactivate perks?', body: 'will be set to inactive and the perk dates cleared.', button: 'Deactivate' },
  remove: { title: 'Remove member?', body: 'will be removed from this list.', button: 'Remove' },
}

export default function Perks() {
  const [members, setMembers] = useState<PerkMember[]>([])
  const [name, setName] = useState('')
  const [joined, setJoined] = useState(today)
  const [memberClass, setMemberClass] = useState('')
  const [error, setError] = useState('')
  const [asking, setAsking] = useState<Ask | null>(null)
  const [now, setNow] = useState(Date.now())
  const modal = useRef<HTMLDialogElement>(null)
  const [points, setPoints] = useState('')
  const { isAdmin } = useAuth()

  const load = useCallback(async () => {
    setMembers(check(await supabase.from('perk_members').select().order('name')) ?? [])
    setNow(Date.now())
  }, [])

  /** Run a change, reload, and show any error. Returns false if it failed. */
  async function run(action: () => Promise<unknown>) {
    try {
      setError('')
      await action()
      await load()
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    }
  }

  useEffect(() => {
    load().catch((e) => setError(e.message))
    // Keeps statuses current and picks up changes made by other people.
    const id = setInterval(() => load().catch(() => {}), 15000)
    return () => clearInterval(id)
  }, [load])

  useEffect(() => {
    if (asking) modal.current?.showModal()
    else modal.current?.close()
  }, [asking])

  async function add(e: FormEvent) {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return
    if (members.some((m) => m.name.toLowerCase() === clean.toLowerCase())) return setError(`${clean} is already on the list.`)
    const ok = await run(async () => check(await supabase.from('perk_members').insert({ name: clean, class: memberClass, date_joined: joined || today() })))
    if (ok) { setName(''); setMemberClass('') }
  }

  const update = (id: string, patch: Partial<PerkMember>) =>
    run(async () => {
      const rows = check(await supabase.from('perk_members').update(patch).eq('id', id).select())
      if (!rows?.length) throw new Error('Not saved. Only approved admins can change perks.')
    })

  function confirmAction(e: FormEvent) {
    e.preventDefault()
    if (!asking) return
    const { action, member } = asking
    setAsking(null)
    if (action === 'remove') run(async () => check(await supabase.from('perk_members').delete().eq('id', member.id)))
    else if (action === 'deactivate') update(member.id, { perk_given_at: null, perk_expires_at: null, perk_points: null })
    else {
      const given = Date.now()
      update(member.id, { perk_given_at: new Date(given).toISOString(), perk_expires_at: new Date(given + WEEK).toISOString(), perk_points: Number(points) })
    }
  }

  const isActive = (m: PerkMember) => m.perk_expires_at !== null && Date.parse(m.perk_expires_at) > now
  const active = members.filter(isActive).length

  return (
    <>
      <h1>Perks Distribution</h1>
      {error && <p className="error banner" role="alert">{error}</p>}

      {!isAdmin && <p className="muted">View only. Approved admins can log in to make changes.</p>}

      {isAdmin && <form className="card row" onSubmit={add}>
        <label>Member name<input required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>Class
          <select required value={memberClass} onChange={(e) => setMemberClass(e.target.value)}>
            <option value="" disabled>Choose a class</option>
            {classOptions}
          </select>
        </label>
        <label>Date joined<input type="date" required value={joined} onChange={(e) => setJoined(e.target.value)} /></label>
        <button className="fit">Add member</button>
      </form>}

      <section className="card">
        <p className="muted">{members.length} members · {active} active</p>
        {!members.length ? (
          <p>No members yet.</p>
        ) : (
          <div className="scroll">
            <table className="perks">
              <thead>
                <tr><th>#</th><th>Member</th><th>Class</th><th>Date joined</th><th>Status</th><th>Guild points</th><th>Perks given</th><th>Perks expire</th>{isAdmin && <th>Action</th>}</tr>
              </thead>
              <tbody>
                {members.map((m, i) => (
                  <tr key={m.id}>
                    <td>{i + 1}</td>
                    <td><strong>{m.name}</strong></td>
                    <td>
                      {!isAdmin ? m.class ?? '—' : (
                        <select aria-label={`Class for ${m.name}`} value={m.class ?? ''}
                          onChange={(e) => update(m.id, { class: e.target.value })}>
                          <option value="" disabled>Choose a class</option>
                          {classOptions}
                        </select>
                      )}
                    </td>
                    <td>
                      {!isAdmin ? m.date_joined : <input type="date" aria-label={`Date joined for ${m.name}`} key={m.date_joined} defaultValue={m.date_joined}
                        onBlur={(e) => e.target.value && e.target.value !== m.date_joined && update(m.id, { date_joined: e.target.value })} />}
                    </td>
                    <td><span className={isActive(m) ? 'pill' : 'pill dead'}>{isActive(m) ? 'ACTIVE' : 'INACTIVE'}</span></td>
                    <td><strong>{isActive(m) ? m.perk_points ?? '—' : '—'}</strong></td>
                    <td>{m.perk_given_at ? fmt(m.perk_given_at) : '—'}</td>
                    <td>{m.perk_expires_at ? fmt(m.perk_expires_at) : '—'}</td>
                    {isAdmin && <td>
                      <div className="actions">
                        {isActive(m)
                          ? <button className="ghost" onClick={() => setAsking({ action: 'deactivate', member: m })}>Deactivate</button>
                          : <button onClick={() => { setPoints(''); setAsking({ action: 'give', member: m }) }}>Give perks</button>}
                        <button className="danger" aria-label={`Remove ${m.name}`} onClick={() => setAsking({ action: 'remove', member: m })}>✕</button>
                      </div>
                    </td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <dialog ref={modal} className="modal" onClose={() => setAsking(null)}>
        {asking && (
          <form onSubmit={confirmAction}>
            <h2>{TEXT[asking.action].title}</h2>
            <p><strong>{asking.member.name}</strong> {TEXT[asking.action].body}</p>
            {asking.action === 'give' && (
              <label>Guild points
                <input type="number" min="1" max="1000000000" step="1" required autoFocus inputMode="numeric"
                  value={points} onChange={(e) => setPoints(e.target.value)} />
              </label>
            )}
            <div className="actions">
              <button type="button" className="ghost" onClick={() => setAsking(null)}>Cancel</button>
              <button>{TEXT[asking.action].button}</button>
            </div>
          </form>
        )}
      </dialog>
    </>
  )
}
