import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { check, supabase } from '../lib/supabase'
import { distribute, summary } from '../lib/distribute'
import { fmt } from '../lib/time'
import type { Hunt } from '../lib/types'
import { ITEMS } from '../items'
import Timers from './Timers'

export default function BossHunt() {
  const [hunts, setHunts] = useState<Hunt[]>([])
  const [error, setError] = useState('')

  // The hunt form
  const [editing, setEditing] = useState<string | null>(null)
  const [qty, setQty] = useState<Record<string, string>>({})
  const [memberText, setMemberText] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setHunts(check(await supabase.from('hunts').select().order('hunted_at', { ascending: false }).limit(50)) ?? [])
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
  const itemNames = [...new Set([...ITEMS, ...Object.keys(qty)])]
  const drops = itemNames.map((name) => ({ name, qty: Math.max(0, Math.floor(Number(qty[name]) || 0)) }))
  // One member per line (commas also work); repeated names count once.
  const joined: string[] = []
  for (const part of memberText.split(/[,\n]/)) {
    const name = part.trim()
    if (name && !joined.some((n) => n.toLowerCase() === name.toLowerCase())) joined.push(name)
  }
  function shuffle() {
    const names = [...joined]
    for (let i = names.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[names[i], names[j]] = [names[j], names[i]]
    }
    setMemberText(names.join('\n'))
    setNotice('Names shuffled.')
  }

  function reset() {
    setEditing(null); setQty({}); setMemberText(''); setNotice('')
  }

  function edit(h: Hunt) {
    setEditing(h.id)
    setQty(Object.fromEntries(h.items.map((d) => [d.name, String(d.qty)])))
    setMemberText(h.members.join('\n'))
    setNotice('')
    document.getElementById('hunt-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  async function saveHunt() {
    setNotice('')
    if (!joined.length) return setError('Add at least one member.')
    if (!drops.some((d) => d.qty)) return setError('Enter at least one drop.')
    const hunt = { items: drops.filter((d) => d.qty), members: joined }
    setSaving(true)
    const ok = await run(async () =>
      check(editing
        ? await supabase.from('hunts').update(hunt).eq('id', editing)
        : await supabase.from('hunts').insert({ ...hunt, boss_name: 'Boss hunt' })))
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

      <Timers />

      <section className="card stack" id="hunt-form">
        {editing && <p className="muted">Editing a saved hunt. Press Clear to cancel.</p>}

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
        <textarea rows={6} aria-label="Member names, one per line" placeholder={'Me\nJohn\nMark\nPeter'}
          value={memberText} onChange={(e) => setMemberText(e.target.value)} />
        <button type="button" className="ghost" onClick={shuffle} disabled={joined.length < 2}>Shuffle names</button>

        <h3>3. Distribution</h3>
        {!drops.some((d) => d.qty) || !joined.length ? (
          <p className="muted">Enter drops and pick members to see the split.</p>
        ) : (
          <Split hunt={{ items: drops, members: joined }} />
        )}

        <div className="row">
          <button className="fit" onClick={saveHunt} disabled={saving}>{editing ? 'Save changes' : 'Save hunt'}</button>
          <button className="fit ghost" onClick={() => copy(summary(drops, joined))}>Copy result</button>
          <button className="fit ghost" onClick={reset}>Clear</button>
          <button className="fit ghost" onClick={() => window.print()}>Print</button>
        </div>
        {notice && <p role="status">{notice}</p>}
      </section>

      <section className="card stack no-print">
        <h2>Hunt history</h2>
        {!hunts.length && <p className="muted">No hunts saved yet.</p>}
        {hunts.map((h) => (
          <details key={h.id}>
            <summary><strong>{fmt(h.hunted_at)}</strong> · {h.members.length} members</summary>
            <Split hunt={h} />
            <div className="row">
              <button className="fit ghost" onClick={() => edit(h)}>Edit</button>
              <button className="fit ghost" onClick={() => copy(summary(h.items, h.members))}>Copy result</button>
              <button className="fit danger" onClick={() => {
                if (confirm(`Delete the hunt from ${fmt(h.hunted_at)}?`))
                  run(async () => check(await supabase.from('hunts').delete().eq('id', h.id)))
              }}>Delete</button>
            </div>
          </details>
        ))}
      </section>
    </>
  )
}

function Split({ hunt }: { hunt: Pick<Hunt, 'items' | 'members'> }) {
  const rows = distribute(hunt.items, hunt.members)
  const left = rows.filter((r) => r.leftover)
  return (
    <div className="stack">
      <p className="muted">Total members: {hunt.members.length}</p>
      <div className="scroll">
        <table>
          <thead><tr><th>Member</th>{rows.map((r) => <th key={r.name}>{r.name}</th>)}</tr></thead>
          <tbody>
            {hunt.members.map((m, i) => (
              <tr key={m}><td><strong>{i + 1}. {m}</strong></td>{rows.map((r) => <td key={r.name}>{r.shares[i]}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="leftovers">
        <h3>Undistributed leftovers</h3>
        {left.length ? left.map((r) => <div key={r.name}>{r.name}: <strong>{r.leftover}</strong></div>) : <div>None</div>}
      </div>
    </div>
  )
}
