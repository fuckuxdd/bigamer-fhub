import { useEffect, useRef, useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'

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
  output.gain.value = 0.36
  output.connect(context.destination)

  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const noiseData = noise.getChannelData(0)
  for (let index = 0; index < noiseData.length; index += 1) {
    noiseData[index] = Math.random() * 2 - 1
  }

  const bpm = 82
  const stepLength = 60 / bpm / 4
  const melody = [196, 233.08, 261.63, 233.08, 174.61, 207.65, 233.08, 207.65]
  let step = 0
  let nextTime = context.currentTime + 0.04

  const schedule = () => {
    while (nextTime < context.currentTime + 0.12) {
      if (step % 4 === 0) {
        playTone(context, output, nextTime, melody[(step / 4) % melody.length], 0.3, 0.12)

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
  const [count, setCount] = useState(0)
  const [musicPlaying, setMusicPlaying] = useState(false)
  const [musicError, setMusicError] = useState('')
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
    setMusicError('')
    try {
      if (!audioContext.current) {
        audioContext.current = new window.AudioContext()
      }
      const context = audioContext.current

      if (musicPlaying) {
        if (beatTimer.current !== null) {
          window.clearInterval(beatTimer.current)
          beatTimer.current = null
        }
        await context.suspend()
        setMusicPlaying(false)
        return
      }

      await context.resume()
      beatTimer.current = startBeat(context)
      setMusicPlaying(true)
    } catch {
      setMusicError('Nem sikerült elindítani a zenét.')
    }
  }

  return (
    <>
      <section id="center">
        <div className="hero">
          <img src={heroImg} className="base" width="170" height="179" alt="" />
          <img src={reactLogo} className="framework" alt="React logo" />
          <img src={viteLogo} className="vite" alt="Vite logo" />
        </div>
        <div>
          <h1>Get started</h1>
          <p>
            Edit <code>src/App.tsx</code> and save to test <code>HMR</code>
          </p>
        </div>
        <button
          type="button"
          className="counter"
          onClick={() => setCount((count) => count + 1)}
        >
          Count is {count}
        </button>
      </section>

      <div className="ticks"></div>

      <section id="next-steps">
        <div id="docs">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#documentation-icon"></use>
          </svg>
          <h2>Documentation</h2>
          <p>Your questions, answered</p>
          <ul>
            <li>
              <a href="https://vite.dev/" target="_blank">
                <img className="logo" src={viteLogo} alt="" />
                Explore Vite
              </a>
            </li>
            <li>
              <a href="https://react.dev/" target="_blank">
                <img className="button-icon" src={reactLogo} alt="" />
                Learn more
              </a>
            </li>
          </ul>
        </div>
        <div id="social">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#social-icon"></use>
          </svg>
          <h2>Connect with us</h2>
          <p>Join the Vite community</p>
          <ul>
            <li>
              <a href="https://github.com/vitejs/vite" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#github-icon"></use>
                </svg>
                GitHub
              </a>
            </li>
            <li>
              <a href="https://chat.vite.dev/" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#discord-icon"></use>
                </svg>
                Discord
              </a>
            </li>
            <li>
              <a href="https://x.com/vite_js" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#x-icon"></use>
                </svg>
                X.com
              </a>
            </li>
            <li>
              <a href="https://bsky.app/profile/vite.dev" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#bluesky-icon"></use>
                </svg>
                Bluesky
              </a>
            </li>
          </ul>
        </div>
      </section>

      <div className="ticks"></div>
      <section id="spacer"></section>

      <div className={`floating-headphones${musicPlaying ? ' is-playing' : ''}`}>
        <div className="headphone-sparkle sparkle-one" aria-hidden="true">✦</div>
        <div className="headphone-sparkle sparkle-two" aria-hidden="true">✦</div>
        <button
          className="headphone-button"
          type="button"
          onClick={() => void toggleMusic()}
          aria-label={musicPlaying ? 'Zene megállítása' : 'Zene indítása'}
          aria-pressed={musicPlaying}
        >
          <svg viewBox="0 0 180 170" role="img" aria-label="Lebegő, mosolygós fejhallgató">
            <defs>
              <linearGradient id="headband" x1="37" x2="142" y1="31" y2="122" gradientUnits="userSpaceOnUse">
                <stop stopColor="#c692ff" />
                <stop offset="1" stopColor="#7445d7" />
              </linearGradient>
              <linearGradient id="earcups" x1="42" x2="140" y1="88" y2="142" gradientUnits="userSpaceOnUse">
                <stop stopColor="#ffb5dc" />
                <stop offset="1" stopColor="#a775ff" />
              </linearGradient>
            </defs>
            <ellipse cx="90" cy="148" rx="43" ry="8" fill="#8061a5" opacity=".18" />
            <path d="M37 94V73a53 53 0 0 1 106 0v21" fill="none" stroke="#291d3a" strokeLinecap="round" strokeWidth="23" />
            <path d="M37 91V73a53 53 0 0 1 106 0v18" fill="none" stroke="url(#headband)" strokeLinecap="round" strokeWidth="15" />
            <rect x="23" y="82" width="38" height="59" rx="17" fill="#291d3a" />
            <rect x="119" y="82" width="38" height="59" rx="17" fill="#291d3a" />
            <rect x="27" y="84" width="31" height="52" rx="14" fill="url(#earcups)" />
            <rect x="122" y="84" width="31" height="52" rx="14" fill="url(#earcups)" />
            <rect x="35" y="94" width="15" height="33" rx="7.5" fill="#44305d" />
            <rect x="130" y="94" width="15" height="33" rx="7.5" fill="#44305d" />
            <path d="M75 101c0-5 3-8 6-8s6 3 6 8" fill="none" stroke="#281d39" strokeLinecap="round" strokeWidth="4" />
            <path d="M96 101c0-5 3-8 6-8s6 3 6 8" fill="none" stroke="#281d39" strokeLinecap="round" strokeWidth="4" />
            <path d="M84 113c4 5 10 5 14 0" fill="none" stroke="#281d39" strokeLinecap="round" strokeWidth="3.5" />
            <circle cx="75" cy="110" r="4" fill="#ff91c7" opacity=".8" />
            <circle cx="109" cy="110" r="4" fill="#ff91c7" opacity=".8" />
            <path d="m47 44 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Zm88 12 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" fill="#c6f979" />
          </svg>
          <span className="headphone-caption">
            {musicPlaying ? 'PAUSE' : 'PLAY A BEAT'}
          </span>
        </button>
        <span className="headphone-waves" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        {musicError && <span className="headphone-error" role="alert">{musicError}</span>}
      </div>
    </>
  )
}

export default App
