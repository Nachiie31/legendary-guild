import { useEffect, useRef, useState } from 'react'
import './MusicButton.css'

// Lives in the top bar, so the song keeps playing while you change pages.
export default function MusicButton() {
  const audio = useRef<HTMLAudioElement>(null)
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
      if ((e?.target as Element | undefined)?.closest?.('.music')) return
      player.play().then(stopWaiting).catch(() => {})
    }
    window.addEventListener('pointerdown', start)
    window.addEventListener('keydown', start)
    start()
    return stopWaiting
  }, [])

  function toggle() {
    const player = audio.current!
    if (player.paused) player.play().catch(() => {})
    else player.pause()
  }

  return (
    <>
      <button className="music" onClick={toggle}>{playing ? '❚❚ Pause music' : '▶ Play music'}</button>
      <audio ref={audio} src="/music.mp3" loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
    </>
  )
}
