import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { configured } from './lib/supabase'
import Home from './pages/Home'
import BossHunt from './pages/BossHunt'
import Events from './pages/Events'

export default function App() {
  if (!configured)
    return <main><p className="card">Add VITE_SUPABASE_URL and VITE_SUPABASE_KEY, then redeploy. See the README.</p></main>

  return (
    <>
      <nav>
        <strong>Legendary Guild</strong>
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/boss-hunt">Boss Hunt</NavLink>
        <NavLink to="/events">Guild Events</NavLink>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/boss-hunt" element={<BossHunt />} />
          <Route path="/events" element={<Events />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  )
}
