import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { check, supabase } from '../lib/supabase'
import { distribute, summary } from '../lib/distribute'
import { countdown, fmt, fromLocalInput, toLocalInput } from '../lib/time'
import type { Boss, Hunt, Item, Member } from '../lib/types'

export default function BossHunt() {
  const [bosses, setBosses] = useState<Boss[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [roster, setRoster] = useState<Member[]>([])
  const [hunts, setHunts] = useState<Hunt[]>([])
  const [error, setError] = useState('')

  // The hunt form
  const [editing, setEditing] = useState<string | null>(null)
  const [bossName, setBossName] = useState('')
  const [huntedAt, setHuntedAt] = useState(() => toLocalInput(new Date()))
  const [qty, setQty] = useState<Record<string, string>>({})
  const [joined, setJoined] = useState<string[]>([])
  const [newNames, setNewNames] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const [b, i, m, h] = await Promise.all([
      supabase.from('bosses').select().order('name'),
      supabase.from('items').select().order('sort_order'),
      supabase.from('members').select().order('name'),
      supabase.from('hunts').select().order('hunted_at', { ascending: false }).limit(50),
    ])
    setBosses(check(b) ?? [])
    setItems(check(i) ?? [])
    setRoster(check(m) ?? [])
    setHunts(check(h) ?? [])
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
  useEffect(() => { load().catch((e) => setError(e.message)) }, [load])

  // Item names in the form: current items, plus any only found on the hunt being edited.
  const itemNames = [...new Set([...items.map((i) => i.name), ...Object.keys(qty)])]
  const drops = itemNames.map((name) => ({ name, qty: Math.max(0, Math.floor(Number(qty[name]) || 0)) }))
  const rows = distribute(drops, joined.length)

  const has = (list: string[], name: string) => list.some((n) => n.toLowerCase() === name.toLowerCase())

  async function addMembers(e: FormEvent) {
    e.preventDefault()
    const names = newNames.split(/[,\n]/).map((n) => n.trim()).filter(Boolean)
    const next = [...joined]
    const fresh: string[] = []
    for (const n of names) {
      const known = roster.find((m) => m.name.toLowerCase() === n.toLowerCase())?.name
      const name = known ?? n
      if (!known && !has(fresh, name)) fresh.push(name)
      if (!has(next, name)) next.push(name)
    }
    const ok = !fresh.length || (await run(async () =>
      check(await supabase.from('members').insert(fresh.map((name) => ({ name }))))))
    if (ok) { setJoined(next); setNewNames('') }
  }

  function reset() {
    setEditing(null); setBossName(''); setQty({}); setJoined([])
    setHuntedAt(toLocalInput(new Date()))
  }

  function edit(h: Hunt) {
    setEditing(h.id)
    setBossName(h.boss_name)
    setHuntedAt(toLocalInput(h.hunted_at))
    setQty(Object.fromEntries(h.items.map((d) => [d.name, String(d.qty)])))
    setJoined(h.members)
    setNotice('')
    document.getElementById('hunt-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  async function saveHunt() {
    setNotice('')
    if (!bossName.trim()) return setError('Enter the boss name.')
    if (newNames.trim()) return setError('Press Add to include the names you typed.')
    if (!joined.length) return setError('Add at least one member.')
    if (!drops.some((d) => d.qty)) return setError('Enter at least one drop.')
    const hunt = {
      boss_name: bossName.trim(),
      hunted_at: fromLocalInput(huntedAt || toLocalInput(new Date())),
      items: drops.filter((d) => d.qty),
      members: joined,
    }
    setSaving(true)
    const ok = await run(async () =>
      check(editing
        ? await supabase.from('hunts').update(hunt).eq('id', editing)
        : await supabase.from('hunts').insert(hunt)))
    setSaving(false)
    if (ok) { reset(); setNotice('Hunt saved.') }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setNotice('Copied.')
    } catch {
      setError('Your browser blocked copying.')
    }
  }

  return (
    <>
      <h1>Boss Hunt</h1>
      {error && <p className="error banner" role="alert">{error}</p>}

      <Timers bosses={bosses} run={run} />

      <section className="card stack" id="hunt-form">
        <h2>{editing ? 'Edit hunt' : 'New hunt'}</h2>
        <div className="row">
          <label>Boss
            <input list="boss-list" value={bossName} onChange={(e) => setBossName(e.target.value)} />
            <datalist id="boss-list">{bosses.map((b) => <option key={b.id} value={b.name} />)}</datalist>
          </label>
          <label>Date and time
            <input type="datetime-local" value={huntedAt} onChange={(e) => setHuntedAt(e.target.value)} />
          </label>
        </div>

        <h3>1. Drops</h3>
        <div className="grid">
          {itemNames.map((name) => (
            <label key={name}>{name}
              <input type="number" min="0" step="1" inputMode="numeric" placeholder="0"
                value={qty[name] ?? ''} onChange={(e) => setQty({ ...qty, [name]: e.target.value })} />
            </label>
          ))}
        </div>

        <h3>2. Members who joined ({joined.length})</h3>
        <form className="row" onSubmit={addMembers}>
          <input aria-label="New member names" placeholder="Type names, separated by commas"
            value={newNames} onChange={(e) => setNewNames(e.target.value)} />
          <button className="fit">Add</button>
        </form>
        <div className="chips">
          {[...new Set([...roster.map((m) => m.name), ...joined])].map((name) => (
            <button type="button" key={name} aria-pressed={joined.includes(name)}
              className={joined.includes(name) ? 'chip on' : 'chip'}
              onClick={() => setJoined(joined.includes(name) ? joined.filter((n) => n !== name) : [...joined, name])}>
              {name}
            </button>
          ))}
        </div>

        <h3>3. Distribution</h3>
        {!rows.length || !joined.length ? (
          <p className="muted">Enter drops and pick members to see the split.</p>
        ) : (
          <Split hunt={{ items: drops, members: joined }} />
        )}

        <div className="row">
          <button className="fit" onClick={saveHunt} disabled={saving}>{editing ? 'Save changes' : 'Save hunt'}</button>
          <button className="fit ghost" onClick={() => copy(summary(bossName || 'Boss', drops, joined))}>Copy result</button>
          <button className="fit ghost" onClick={reset}>Clear</button>
        </div>
        {notice && <p role="status">{notice}</p>}
      </section>

      <section className="card stack">
        <h2>Hunt history</h2>
        {!hunts.length && <p className="muted">No hunts saved yet.</p>}
        {hunts.map((h) => (
          <details key={h.id}>
            <summary><strong>{h.boss_name}</strong> · {fmt(h.hunted_at)} · {h.members.length} members</summary>
            <Split hunt={h} />
            <div className="row">
              <button className="fit ghost" onClick={() => edit(h)}>Edit</button>
              <button className="fit ghost" onClick={() => copy(summary(h.boss_name, h.items, h.members))}>Copy result</button>
              <button className="fit danger" onClick={() => {
                if (confirm(`Delete the ${h.boss_name} hunt?`))
                  run(async () => check(await supabase.from('hunts').delete().eq('id', h.id)))
              }}>Delete</button>
            </div>
          </details>
        ))}
      </section>

      <Lists items={items} roster={roster} run={run} />
    </>
  )
}

type Run = (action: () => Promise<unknown>) => Promise<boolean>

function Split({ hunt }: { hunt: Pick<Hunt, 'items' | 'members'> }) {
  const rows = distribute(hunt.items, hunt.members.length)
  const share = rows.filter((r) => r.each).map((r) => `${r.each} ${r.name}`).join(' · ') || 'Nothing to hand out'
  return (
    <div className="stack">
      <div className="scroll">
        <table>
          <thead><tr><th>Item</th><th>Total</th><th>Per member</th><th>Left over</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}><td>{r.name}</td><td>{r.total}</td><td><strong>{r.each}</strong></td><td>{r.leftover}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="shares">
        {hunt.members.map((m) => <li key={m}><strong>{m}</strong> {share}</li>)}
      </ul>
    </div>
  )
}

function Timers({ bosses, run }: { bosses: Boss[]; run: Run }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const setKill = (id: string, at: string | null) =>
    run(async () => check(await supabase.from('bosses').update({ last_killed_at: at }).eq('id', id)))

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    const respawn_minutes = Number(f.get('hours') || 0) * 60 + Number(f.get('minutes') || 0)
    const name = String(f.get('name')).trim()
    if (!name || respawn_minutes <= 0) return void run(async () => { throw new Error('Enter a boss name and respawn time.') })
    if (await run(async () => check(await supabase.from('bosses').insert({ name, respawn_minutes })))) form.reset()
  }

  return (
    <section className="card stack">
      <h2>Respawn timers</h2>
      {!bosses.length && <p className="muted">No bosses yet. Add one below.</p>}
      {bosses.map((b) => {
        const next = b.last_killed_at ? Date.parse(b.last_killed_at) + b.respawn_minutes * 60000 : null
        return (
          <div className="boss" key={b.id}>
            <div>
              <strong>{b.name}</strong>
              <div className="muted">
                Every {Math.floor(b.respawn_minutes / 60)}h {b.respawn_minutes % 60}m
                {next && ` · spawns ${fmt(next)}`}
              </div>
            </div>
            <div className={next && next <= now ? 'timer up' : 'timer'}>
              {next === null ? 'No kill yet' : next <= now ? 'SPAWNED' : countdown(next - now)}
            </div>
            <div className="row">
              <button className="fit" onClick={() => {
                if (confirm(`Mark ${b.name} as killed now?`)) setKill(b.id, new Date().toISOString())
              }}>Killed now</button>
              <label className="fit">Killed at
                <input type="datetime-local" key={b.last_killed_at}
                  defaultValue={b.last_killed_at ? toLocalInput(b.last_killed_at) : ''}
                  onBlur={(e) => {
                    const v = e.target.value
                    if (v && (!b.last_killed_at || v !== toLocalInput(b.last_killed_at))) setKill(b.id, fromLocalInput(v))
                  }} />
              </label>
              <button className="fit danger" onClick={() => {
                if (confirm(`Remove ${b.name}?`)) run(async () => check(await supabase.from('bosses').delete().eq('id', b.id)))
              }}>Remove</button>
            </div>
          </div>
        )
      })}
      <form className="row" onSubmit={add}>
        <label>Boss name<input name="name" required /></label>
        <label>Hours<input name="hours" type="number" min="0" /></label>
        <label>Minutes<input name="minutes" type="number" min="0" max="59" /></label>
        <button className="fit">Add boss</button>
      </form>
    </section>
  )
}

function Lists({ items, roster, run }: { items: Item[]; roster: Member[]; run: Run }) {
  const [item, setItem] = useState('')
  async function addItem(e: FormEvent) {
    e.preventDefault()
    const name = item.trim()
    if (!name) return
    const sort_order = Math.max(0, ...items.map((i) => i.sort_order)) + 1
    if (await run(async () => check(await supabase.from('items').insert({ name, sort_order })))) setItem('')
  }
  const remove = (table: 'items' | 'members', id: string, name: string) => {
    if (confirm(`Remove ${name}? Saved hunts keep it.`))
      run(async () => check(await supabase.from(table).delete().eq('id', id)))
  }
  return (
    <section className="card stack">
      <h2>Manage lists</h2>
      <h3>Drop items</h3>
      <div className="chips">
        {items.map((i) => <button key={i.id} className="chip" onClick={() => remove('items', i.id, i.name)}>{i.name} ✕</button>)}
      </div>
      <form className="row" onSubmit={addItem}>
        <input aria-label="New item name" placeholder="New item name" value={item} onChange={(e) => setItem(e.target.value)} />
        <button className="fit">Add item</button>
      </form>
      <h3>Member roster</h3>
      <div className="chips">
        {roster.map((m) => <button key={m.id} className="chip" onClick={() => remove('members', m.id, m.name)}>{m.name} ✕</button>)}
      </div>
    </section>
  )
}
