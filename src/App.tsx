import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import Accounts from './pages/Accounts'
import { configured } from './lib/supabase'
import Home from './pages/Home'
import BossHunt from './pages/BossHunt'
import Events from './pages/Events'
import Perks from './pages/Perks'
import MusicButton from './MusicButton'

export default function App() {
  const { profile, isSuper } = useAuth()

  if (!configured)
    return <main><p className="card">Add VITE_SUPABASE_URL and VITE_SUPABASE_KEY, then redeploy. See the README.</p></main>

  return (
    <>
      <nav>
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/boss-hunt">Boss Hunt</NavLink>
        <NavLink to="/events">Guild Events</NavLink>
        <NavLink to="/perks">Perks Distribution</NavLink>
        {isSuper && <NavLink to="/accounts">Accounts</NavLink>}
        {profile
          ? <button className="linklike" onClick={() => supabase.auth.signOut()}>Log out</button>
          : <NavLink to="/login">Log in</NavLink>}
        <MusicButton />
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/boss-hunt" element={<BossHunt />} />
          <Route path="/events" element={<Events />} />
          <Route path="/perks" element={<Perks />} />
          <Route path="/login" element={<Login />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  )
}
