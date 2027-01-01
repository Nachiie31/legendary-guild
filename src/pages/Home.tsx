import { useRef } from 'react'
import './Home.css'
import { useAuth } from '../auth'
import Dashboard from './Dashboard'

const embers = Array.from({ length: 36 }, () => ({
  left: `${Math.random() * 100}%`,
  width: `${2 + Math.random() * 4}px`,
  animationDuration: `${5 + Math.random() * 7}s`,
  animationDelay: `${-Math.random() * 12}s`,
}))

export default function Home() {
  const viewer = useRef<HTMLDialogElement>(null)
  const { loading, profile, isAdmin } = useAuth()

  if (loading) return <p>Loading…</p>

  return (
    <>
      {profile && !isAdmin && (
        <p className="card" role="status">
          {profile.role === 'rejected'
            ? 'Your account was not approved. Ask your guild super admin.'
            : 'Your account is waiting for the super admin to approve it.'}
        </p>
      )}
      {isAdmin ? <Dashboard /> : <section className="lg-hero">
        <div className="lg-embers" aria-hidden="true">
          {embers.map((style, i) => <span key={i} style={style} />)}
        </div>
        <div className="lg-badge">
          <img src="/badge.png" alt="Legendary Guild badge" />
          <div className="lg-shine" aria-hidden="true" />
        </div>
        <h1>Legendary Guild</h1>
      </section>}

      <section className="lg-champion">
        <h2>Hall of Champions</h2>
        <button onClick={() => viewer.current?.showModal()} aria-label="View the champion picture full size">
          <img src="/champion.jpg" alt="Legendary Guild members celebrating as champion" width="1672" height="941" />
        </button>
        <p>Tap the picture to view it larger</p>
      </section>

      <dialog ref={viewer} className="lg-viewer" onClick={() => viewer.current?.close()}>
        <img src="/champion.jpg" alt="Legendary Guild champion, full size" />
      </dialog>
    </>
  )
}
