import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { check, supabase } from '../lib/supabase'
import { fmt, fromLocalInput, toLocalInput } from '../lib/time'
import type { GuildEvent } from '../lib/types'

const blank = { title: '', details: '', location: '', starts_at: '' }

export default function Events() {
  const [events, setEvents] = useState<GuildEvent[]>([])
  const [form, setForm] = useState(blank)
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setEvents(check(await supabase.from('events').select().order('starts_at', { ascending: false })) ?? [])
  }, [])
  useEffect(() => { load().catch((e) => setError(e.message)) }, [load])

  const reset = () => { setForm(blank); setEditing(null) }

  async function save(e: FormEvent) {
    e.preventDefault()
    try {
      setError('')
      const row = { ...form, starts_at: fromLocalInput(form.starts_at) }
      check(editing
        ? await supabase.from('events').update(row).eq('id', editing)
        : await supabase.from('events').insert(row))
      reset()
      await load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function remove(ev: GuildEvent) {
    if (!confirm(`Delete ${ev.title}?`)) return
    const { error } = await supabase.from('events').delete().eq('id', ev.id)
    if (error) return setError(error.message)
    if (editing === ev.id) reset()
    await load().catch((e) => setError(e.message))
  }

  return (
    <>
      <h1>Guild Events</h1>
      {error && <p className="error banner" role="alert">{error}</p>}
      <form className="card stack" onSubmit={save}>
        <h2>{editing ? 'Edit event' : 'New event'}</h2>
        <label>Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <div className="row">
          <label>Date and time<input type="datetime-local" required value={form.starts_at}
            onChange={(e) => setForm({ ...form, starts_at: e.target.value })} /></label>
          <label>Location<input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
        </div>
        <label>Details<textarea rows={3} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} /></label>
        <div className="row">
          <button className="fit">{editing ? 'Save changes' : 'Add event'}</button>
          {editing && <button type="button" className="fit ghost" onClick={reset}>Cancel</button>}
        </div>
      </form>
      {!events.length && <p className="muted">No events yet.</p>}
      {events.map((ev) => (
        <article className="card stack" key={ev.id}>
          <h2>{ev.title}</h2>
          <p className="muted">{fmt(ev.starts_at)}{ev.location && ` · ${ev.location}`}</p>
          <p className="pre">{ev.details}</p>
          <div className="row">
            <button className="fit ghost" onClick={() => {
              setEditing(ev.id)
              setForm({ title: ev.title, details: ev.details, location: ev.location, starts_at: toLocalInput(ev.starts_at) })
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}>Edit</button>
            <button className="fit danger" onClick={() => remove(ev)}>Delete</button>
          </div>
        </article>
      ))}
    </>
  )
}
