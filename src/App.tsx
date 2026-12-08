import { useEffect, useRef, useState } from 'react'
import './App.css'

const BPM = 82

function playTone(
  context: AudioContext,
  output: GainNode,
  time: number,
  frequency: number,
  duration: number,
  volume: number,
) {
  const oscillator = context.createOscillator()
  const envelope = context.createGain()

  oscillator.type = 'triangle'
  oscillator.frequency.value = frequency
  envelope.gain.setValueAtTime(0.0001, time)
  envelope.gain.exponentialRampToValueAtTime(volume, time + 0.02)
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration)
  oscillator.connect(envelope)
  envelope.connect(output)
  oscillator.start(time)
  oscillator.stop(time + duration + 0.01)
}

function startBeat(context: AudioContext) {
  const output = context.createGain()
  output.gain.value = 0.32
  output.connect(context.destination)

  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const noiseData = noise.getChannelData(0)
  for (let index = 0; index < noiseData.length; index += 1) {
    noiseData[index] = Math.random() * 2 - 1
  }

  const melody = [196, 233.08, 261.63, 233.08, 174.61, 207.65, 233.08, 207.65]
  const stepLength = 60 / BPM / 4
  let step = 0
  let nextTime = context.currentTime + 0.04

  const schedule = () => {
    while (nextTime < context.currentTime + 0.12) {
      if (step % 4 === 0) {
        playTone(
          context,
          output,
          nextTime,
          melody[(step / 4) % melody.length],
          0.3,
          0.12,
        )

        const kick = context.createOscillator()
        const kickEnvelope = context.createGain()
        kick.type = 'sine'
        kick.frequency.setValueAtTime(110, nextTime)
        kick.frequency.exponentialRampToValueAtTime(42, nextTime + 0.18)
        kickEnvelope.gain.setValueAtTime(0.0001, nextTime)
        kickEnvelope.gain.exponentialRampToValueAtTime(0.48, nextTime + 0.01)
        kickEnvelope.gain.exponentialRampToValueAtTime(0.0001, nextTime + 0.24)
        kick.connect(kickEnvelope)
        kickEnvelope.connect(output)
        kick.start(nextTime)
        kick.stop(nextTime + 0.25)
      }

      if (step === 4 || step === 12) {
        const snare = context.createBufferSource()
        const filter = context.createBiquadFilter()
        const envelope = context.createGain()
        snare.buffer = noise
        filter.type = 'highpass'
        filter.frequency.value = 1400
        envelope.gain.setValueAtTime(0.16, nextTime)
        envelope.gain.exponentialRampToValueAtTime(0.0001, nextTime + 0.14)
        snare.connect(filter)
        filter.connect(envelope)
        envelope.connect(output)
        snare.start(nextTime)
        snare.stop(nextTime + 0.15)
      }

      if (step % 2 === 0) {
        const hat = context.createBufferSource()
        const filter = context.createBiquadFilter()
        const envelope = context.createGain()
        hat.buffer = noise
        filter.type = 'highpass'
        filter.frequency.value = 7500
        envelope.gain.setValueAtTime(0.045, nextTime)
        envelope.gain.exponentialRampToValueAtTime(0.0001, nextTime + 0.035)
        hat.connect(filter)
        filter.connect(envelope)
        envelope.connect(output)
        hat.start(nextTime)
        hat.stop(nextTime + 0.04)
      }

      step = (step + 1) % 16
      nextTime += stepLength
    }
  }

  schedule()
  return window.setInterval(schedule, 25)
}

function App() {
  const [isPlaying, setIsPlaying] = useState(false)
  const [audioError, setAudioError] = useState('')
  const audioContext = useRef<AudioContext | null>(null)
  const beatTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (beatTimer.current !== null) {
        window.clearInterval(beatTimer.current)
      }
      void audioContext.current?.close()
    }
  }, [])

  async function toggleMusic() {
    setAudioError('')

    try {
      if (!audioContext.current) {
        audioContext.current = new window.AudioContext()
      }
      const context = audioContext.current

      if (isPlaying) {
        if (beatTimer.current !== null) {
          window.clearInterval(beatTimer.current)
          beatTimer.current = null
        }
        await context.suspend()
        setIsPlaying(false)
        return
      }

      await context.resume()
      beatTimer.current = startBeat(context)
      setIsPlaying(true)
    } catch {
      setAudioError('A zene most nem indítható el. Próbáld újra.')
    }
  }

  return (
    <main className="soundscape">
      <header className="soundscape-header">
        <a className="brand" href="#home" aria-label="F-HUB kezdőlap">
          f<span>-</span>hub
        </a>
        <span className="status">
          <i className={isPlaying ? 'status-dot active' : 'status-dot'} />
          {isPlaying ? 'MOST SZÓL' : 'KAPCSOLÓDJ KI'}
        </span>
      </header>

      <section className="headphone-scene" id="home" aria-label="Lebegő fejhallgató">
        <div className="scene-glow" />
        <div className="orbit orbit-back" />
        <div className="orbit orbit-front" />
        <div className={`sound-waves${isPlaying ? ' playing' : ''}`} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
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
                <stop stopColor="#e2bbff" />
                <stop offset=".48" stopColor="#a969ff" />
                <stop offset="1" stopColor="#7541dc" />
              </linearGradient>
              <linearGradient id="cup" x1="82" x2="288" y1="130" y2="265">
                <stop stopColor="#ffc2ef" />
                <stop offset=".5" stopColor="#c97bff" />
                <stop offset="1" stopColor="#9952ef" />
              </linearGradient>
              <linearGradient id="pad" x1="100" x2="260" y1="160" y2="260">
                <stop stopColor="#382153" />
                <stop offset="1" stopColor="#201432" />
              </linearGradient>
              <filter id="headphone-shadow" x="-30%" y="-30%" width="160%" height="180%">
                <feDropShadow dx="0" dy="20" floodColor="#9b55ff" floodOpacity=".3" stdDeviation="14" />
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
        <div className="floor-shadow" />
        <span className="scene-caption">82 BPM <b>·</b> F-HUB ORIGINAL</span>
      </section>

      <footer className="player">
        <p className="player-hint">{isPlaying ? 'Lélegezz. Engedd el.' : 'Egy gombnyomás, és indul a flow.'}</p>
        <button
          className={`play-button${isPlaying ? ' playing' : ''}`}
          type="button"
          onClick={() => void toggleMusic()}
          aria-label={isPlaying ? 'Zene megállítása' : 'Zene indítása'}
          aria-pressed={isPlaying}
        >
          <span className="play-icon" aria-hidden="true">{isPlaying ? 'Ⅱ' : '▶'}</span>
          {isPlaying ? 'SZÜNET' : 'INDÍTÁS'}
        </button>
        {audioError && <p className="audio-error" role="alert">{audioError}</p>}
      </footer>
    </main>
  )
}

export default App
