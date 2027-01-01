import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { supabase } from '../lib/supabase'

export default function Login() {
  const { profile, loading, signedIn, problem } = useAuth()
  const [registering, setRegistering] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  if (profile) return <Navigate to="/" replace />

  if (signedIn && !loading)
    return (
      <div className="card stack login">
        <h1>Almost there</h1>
        <p>Your password was accepted, but your account details could not be loaded.</p>
        <p className="error" role="alert">{problem}</p>
        <button onClick={() => supabase.auth.signOut()}>Log out</button>
      </div>
    )

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email'))
    const password = String(f.get('password'))
    setBusy(true)
    setMessage('')
    const { data, error } = registering
      ? await supabase.auth.signUp({ email, password, options: { data: { name: String(f.get('name')).trim() } } })
      : await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) setMessage(error.message)
    else if (!data.session) setMessage('Check your email to confirm your account, then log in.')
  }

  return (
    <form className="card stack login" onSubmit={submit}>
      <h1>{registering ? 'Register' : 'Log in'}</h1>
      {registering && <label>In-game name<input name="name" required maxLength={50} /></label>}
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <label>Password<input name="password" type="password" required minLength={registering ? 8 : undefined}
        autoComplete={registering ? 'new-password' : 'current-password'} /></label>
      {registering && <p className="muted">A super admin must approve your account before you can change anything.</p>}
      {message && <p className="error" role="alert">{message}</p>}
      <button disabled={busy}>{registering ? 'Create account' : 'Log in'}</button>
      <button type="button" className="ghost" onClick={() => { setRegistering(!registering); setMessage('') }}>
        {registering ? 'I already have an account' : 'Create an account'}
      </button>
    </form>
  )
}
