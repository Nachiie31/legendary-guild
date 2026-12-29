import { useEffect, useRef, useState } from 'react'
import './Home.css'

const embers = Array.from({ length: 36 }, () => ({
  left: `${Math.random() * 100}%`,
  width: `${2 + Math.random() * 4}px`,
  animationDuration: `${5 + Math.random() * 7}s`,
  animationDelay: `${-Math.random() * 12}s`,
}))

export default function Home() {
  const audio = useRef<HTMLAudioElement>(null)
  const viewer = useRef<HTMLDialogElement>(null)
  const [playing, setPlaying] = useState(false)

  // Try to start the music. Browsers usually block sound until the first tap or key press.
  useEffect(() => {
    const player = audio.current!
    player.volume = 0.5
    const stopWaiting = () => {
      window.removeEventListener('pointerdown', start)
      window.removeEventListener('keydown', start)
    }
    function start(e?: Event) {
      if ((e?.target as Element | undefined)?.closest?.('.lg-music')) return
      player.play().then(stopWaiting).catch(() => {})
    }
    window.addEventListener('pointerdown', start)
    window.addEventListener('keydown', start)
    start()
    return () => { stopWaiting(); player.pause() }
  }, [])

  function toggle() {
    const player = audio.current!
    if (player.paused) player.play().catch(() => {})
    else player.pause()
  }

  return (
    <>
      <section className="lg-hero">
        <div className="lg-embers" aria-hidden="true">
          {embers.map((style, i) => <span key={i} style={style} />)}
        </div>
        <div className="lg-badge">
          <img src="/badge.png" alt="Legendary Guild badge" />
          <div className="lg-shine" aria-hidden="true" />
        </div>
        <h1>Legendary Guild</h1>
        <button className="lg-music" onClick={toggle}>{playing ? '❚❚ Pause music' : '▶ Play music'}</button>
        <audio ref={audio} src="/music.mp3" loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      </section>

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
