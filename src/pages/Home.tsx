import { useEffect, useState, type FormEvent } from 'react'
import { check, supabase } from '../lib/supabase'
import type { Guild } from '../lib/types'

export default function Home() {
  const [guild, setGuild] = useState<Guild | null>(null)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    supabase.from('guild').select().single().then(({ data, error }) => {
      if (error) setMsg(error.message)
      else setGuild(data)
    })
  }, [])

  if (!guild) return <p>{msg || 'Loading…'}</p>
  const set = (patch: Partial<Guild>) => setGuild({ ...guild, ...patch })

  async function upload(file: File) {
    try {
      setMsg('Uploading…')
      const path = `badge-${Date.now()}.${file.name.split('.').pop()}`
      check(await supabase.storage.from('guild').upload(path, file))
      const badge_url = supabase.storage.from('guild').getPublicUrl(path).data.publicUrl
      check(await supabase.from('guild').update({ badge_url }).eq('id', 1))
      setGuild((g) => g && { ...g, badge_url })
      setMsg('Badge updated.')
    } catch (e) {
      setMsg((e as Error).message)
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    const { name, tagline, about } = guild!
    const { error } = await supabase.from('guild').update({ name, tagline, about }).eq('id', 1)
    setMsg(error?.message ?? 'Saved.')
  }

  return (
    <>
      <section className="card hero">
        {guild.badge_url ? <img src={guild.badge_url} alt="Guild badge" /> : <div className="badge-empty">No badge</div>}
        <h1>{guild.name}</h1>
        <p className="muted">{guild.tagline}</p>
        <p className="pre">{guild.about}</p>
      </section>
      <form className="card stack" onSubmit={save}>
        <h2>Edit guild details</h2>
        <label>Badge (icon)
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
        <label>Guild name<input required value={guild.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <label>Tagline<input value={guild.tagline} onChange={(e) => set({ tagline: e.target.value })} /></label>
        <label>About<textarea rows={4} value={guild.about} onChange={(e) => set({ about: e.target.value })} /></label>
        <button>Save</button>
        {msg && <p role="status">{msg}</p>}
      </form>
    </>
  )
}
