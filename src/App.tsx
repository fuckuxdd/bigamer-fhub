import { useEffect, useRef, useState } from 'react'
import './App.css'

const BPM = 82
const STEPS_PER_BAR = 16

function playKick(context: AudioContext, output: GainNode, time: number) {
  const oscillator = context.createOscillator()
  const envelope = context.createGain()

  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(120, time)
  oscillator.frequency.exponentialRampToValueAtTime(42, time + 0.18)
  envelope.gain.setValueAtTime(0.0001, time)
  envelope.gain.exponentialRampToValueAtTime(0.75, time + 0.008)
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.3)
  oscillator.connect(envelope)
  envelope.connect(output)
  oscillator.start(time)
  oscillator.stop(time + 0.31)
}

function playNoise(
  context: AudioContext,
  output: GainNode,
  buffer: AudioBuffer,
  time: number,
  type: BiquadFilterType,
  frequency: number,
  volume: number,
  duration: number,
) {
  const source = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const envelope = context.createGain()

  source.buffer = buffer
  filter.type = type
  filter.frequency.value = frequency
  envelope.gain.setValueAtTime(volume, time)
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration)
  source.connect(filter)
  filter.connect(envelope)
  envelope.connect(output)
  source.start(time)
  source.stop(time + duration)
}

function playNote(
  context: AudioContext,
  output: GainNode,
  time: number,
  frequency: number,
) {
  const oscillator = context.createOscillator()
  const envelope = context.createGain()

  oscillator.type = 'triangle'
  oscillator.frequency.value = frequency
  envelope.gain.setValueAtTime(0.0001, time)
  envelope.gain.exponentialRampToValueAtTime(0.075, time + 0.025)
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.32)
  oscillator.connect(envelope)
  envelope.connect(output)
  oscillator.start(time)
  oscillator.stop(time + 0.33)
}

function App() {
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioError, setAudioError] = useState('')
  const audioContextRef = useRef<AudioContext | null>(null)
  const schedulerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (schedulerRef.current !== null) {
        window.clearInterval(schedulerRef.current)
      }
      void audioContextRef.current?.close()
    }
  }, [])

  async function toggleMusic() {
    setAudioError('')

    try {
      let context = audioContextRef.current
      if (!context) {
        context = new window.AudioContext()
        audioContextRef.current = context
      }

      if (isPlaying) {
        if (schedulerRef.current !== null) {
          window.clearInterval(schedulerRef.current)
          schedulerRef.current = null
        }
        await context.suspend()
        setIsPlaying(false)
        return
      }

      await context.resume()

      const master = context.createGain()
      master.gain.value = 0.55
      master.connect(context.destination)

      const noiseBuffer = context.createBuffer(
        1,
        context.sampleRate,
        context.sampleRate,
      )
      const noiseData = noiseBuffer.getChannelData(0)
      for (let index = 0; index < noiseData.length; index += 1) {
        noiseData[index] = Math.random() * 2 - 1
      }

      const notes = [110, 130.81, 146.83, 164.81, 146.83, 130.81, 110, 98]
      const stepDuration = 60 / BPM / 4
      let nextStep = 0
      let nextTime = context.currentTime + 0.04

      const schedule = () => {
        while (nextTime < context.currentTime + 0.12) {
          if (nextStep % 4 === 0) {
            playKick(context, master, nextTime)
            playNote(
              context,
              master,
              nextTime,
              notes[(nextStep / 2) % notes.length],
            )
          }
          if (nextStep === 4 || nextStep === 12) {
            playNoise(
              context,
              master,
              noiseBuffer,
              nextTime,
              'highpass',
              1200,
              0.22,
              0.16,
            )
          }
          if (nextStep % 2 === 0) {
            playNoise(
              context,
              master,
              noiseBuffer,
              nextTime,
              'highpass',
              7000,
              0.045,
              0.035,
            )
          }
          nextTime += stepDuration
          nextStep = (nextStep + 1) % STEPS_PER_BAR
        }
      }

      schedule()
      schedulerRef.current = window.setInterval(schedule, 25)
      setIsPlaying(true)
    } catch {
      setAudioError('A hang indítása nem sikerült. Próbáld újra a gombbal.')
      setIsPlaying(false)
    }
  }

  return (
    <main className="landing">
      <header className="topbar">
        <a className="wordmark" href="#home" aria-label="F-HUB kezdőlap">
          <span className="wordmark-icon">f</span>
          <span>hub</span>
          <span className="wordmark-dot">.</span>
        </a>
        <a className="topbar-link" href="#about">
          MI EZ?
          <span aria-hidden="true">↗</span>
        </a>
      </header>

      <section className="hero" id="home">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            A SAJÁT TEMPÓDBAN
          </p>
          <h1>
            Kapcsold ki
            <br />
            <span>a külvilágot.</span>
          </h1>
          <p className="hero-description">
            Egy kis ritmus. Egy kis lebegés.
            <br />
            Ennyi kell a flow-hoz.
          </p>
        </div>

        <div className="headphone-scene" aria-label="Lebegő, zenélő fejhallgató">
          <div className="scene-orbit orbit-one" />
          <div className="scene-orbit orbit-two" />
          <div className={`sound-wave wave-left${isPlaying ? ' wave-active' : ''}`}>
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className={`sound-wave wave-right${isPlaying ? ' wave-active' : ''}`}>
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>

          <div className="headphones">
            <svg
              className="headphone-art"
              viewBox="0 0 360 340"
              role="img"
              aria-labelledby="headphone-title"
            >
              <title id="headphone-title">Mosolygós, lila rajzfilm fejhallgató</title>
              <defs>
                <linearGradient id="band" x1="52" x2="312" y1="70" y2="250">
                  <stop stopColor="#d7a5ff" />
                  <stop offset=".48" stopColor="#a969ff" />
                  <stop offset="1" stopColor="#7541dc" />
                </linearGradient>
                <linearGradient id="cup" x1="82" x2="288" y1="130" y2="265">
                  <stop stopColor="#f4b0ff" />
                  <stop offset=".5" stopColor="#c97bff" />
                  <stop offset="1" stopColor="#9952ef" />
                </linearGradient>
                <linearGradient id="pad" x1="100" x2="260" y1="160" y2="260">
                  <stop stopColor="#31204d" />
                  <stop offset="1" stopColor="#1c1232" />
                </linearGradient>
                <filter id="headphone-shadow" x="-30%" y="-30%" width="160%" height="180%">
                  <feDropShadow dx="0" dy="20" floodColor="#9b55ff" floodOpacity=".27" stdDeviation="14" />
                </filter>
              </defs>
              <g filter="url(#headphone-shadow)" stroke="#241538" strokeLinejoin="round" strokeWidth="9">
                <path
                  d="M75 186v-24C75 91 122 42 180 42s105 49 105 120v24"
                  fill="none"
                  stroke="#241538"
                  strokeLinecap="round"
                  strokeWidth="34"
                />
                <path
                  d="M75 183v-21C75 91 122 42 180 42s105 49 105 120v21"
                  fill="none"
                  stroke="url(#band)"
                  strokeLinecap="round"
                  strokeWidth="22"
                />
                <path d="M77 155h35v108H77c-16 0-29-13-29-29v-50c0-16 13-29 29-29Z" fill="url(#cup)" />
                <path d="M283 155h-35v108h35c16 0 29-13 29-29v-50c0-16-13-29-29-29Z" fill="url(#cup)" />
                <path d="M87 169h19v80H87c-8 0-14-6-14-14v-52c0-8 6-14 14-14Z" fill="url(#pad)" strokeWidth="7" />
                <path d="M273 169h-19v80h19c8 0 14-6 14-14v-52c0-8-6-14-14-14Z" fill="url(#pad)" strokeWidth="7" />
                <path d="M138 76c10-9 24-15 39-16" fill="none" stroke="#f6ddff" strokeLinecap="round" strokeWidth="7" />
                <path d="M81 176v19" fill="none" stroke="#ffe2ff" strokeLinecap="round" strokeWidth="6" />
                <path d="M279 176v19" fill="none" stroke="#ffe2ff" strokeLinecap="round" strokeWidth="6" />
              </g>
              <g className="headphone-face">
                <ellipse cx="153" cy="197" rx="5.5" ry="8" fill="#241538" />
                <ellipse cx="207" cy="197" rx="5.5" ry="8" fill="#241538" />
                <path d="M164 213c9 9 23 9 32 0" fill="none" stroke="#241538" strokeLinecap="round" strokeWidth="5" />
                <ellipse cx="137" cy="208" rx="8" ry="4" fill="#ff91c8" opacity=".8" />
                <ellipse cx="223" cy="208" rx="8" ry="4" fill="#ff91c8" opacity=".8" />
              </g>
              <path d="m60 96 5 11 11 5-11 5-5 11-5-11-11-5 11-5 5-11Zm244 42 4 9 9 4-9 4-4 9-4-9-9-4 9-4 4-9Z" fill="#d2ff73" />
              <circle cx="103" cy="91" r="5" fill="#73e8ff" />
              <circle cx="265" cy="102" r="4" fill="#ff9dda" />
            </svg>
          </div>
          <div className="sound-puck" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>

        <div className="player-card">
          <button
            className={`play-button${isPlaying ? ' is-playing' : ''}`}
            onClick={() => void toggleMusic()}
            type="button"
            aria-label={isPlaying ? 'Zene megállítása' : 'Zene lejátszása'}
          >
            {isPlaying ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5h3v14H8zm5 0h3v14h-3z" fill="currentColor" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m9 6 10 6-10 6V6Z" fill="currentColor" />
              </svg>
            )}
          </button>
          <div className="track-info" aria-live="polite">
            <span className="track-title">
              {isPlaying ? 'Kis esti lebegés' : 'Indítsd el a ritmust'}
            </span>
            <span className="track-subtitle">
              {isPlaying ? `F-HUB ORIGINAL · ${BPM} BPM` : 'F-HUB ORIGINAL · SAJÁT HANG'}
            </span>
          </div>
          <div className={`equalizer${isPlaying ? ' equalizer-active' : ''}`} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>
        {audioError && <p className="audio-error" role="alert">{audioError}</p>}

        <div className="scroll-cue" aria-hidden="true">
          <span />
          GÖRGESS LE
        </div>
      </section>

      <section className="about" id="about">
        <span className="about-kicker">00:01 — FLOW ÁLLAPOT</span>
        <p>
          Nincs playlist. Nincs zaj.
          <br />
          <span>Csak te, a ritmus, meg egy kis lebegés.</span>
        </p>
        <span className="about-note">HANGOLÓDJ RÁ, AMIKOR JÓL ESIK.</span>
      </section>

      <footer className="footer">
        <a className="wordmark footer-mark" href="#home" aria-label="F-HUB, vissza az elejére">
          <span className="wordmark-icon">f</span>
          <span>hub</span>
          <span className="wordmark-dot">.</span>
        </a>
        <span>SAJÁT TEMPÓ. SAJÁT VILÁG.</span>
        <a className="back-top" href="#home" aria-label="Vissza az oldal tetejére">
          ↑
        </a>
      </footer>
    </main>
  )
}

export default App
