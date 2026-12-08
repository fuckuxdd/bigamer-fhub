import { useEffect, useRef, useState } from 'react'
import {
  createRandomPatches,
  formatParameter,
  getParameterSet,
  PARAMETER_SPECS,
  playSynthPatch,
  renderPatchMp3,
  WAVEFORM_LABELS,
  type SynthParameter,
  type SynthPatch,
} from './synth'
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
  const [patches, setPatches] = useState(createRandomPatches)
  const [selectedPatchId, setSelectedPatchId] = useState(1)
  const [editingPatchId, setEditingPatchId] = useState<number | null>(null)
  const [playingPatchId, setPlayingPatchId] = useState<number | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [exportMessage, setExportMessage] = useState('')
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

  function randomizePatches() {
    setPatches(createRandomPatches())
    setSelectedPatchId(1)
    setEditingPatchId(null)
    setExportMessage('')
  }

  function updateParameter(patchId: number, key: SynthParameter, value: number) {
    setPatches((current) =>
      current.map((patch) =>
        patch.id === patchId
          ? { ...patch, parameters: { ...patch.parameters, [key]: value } }
          : patch,
      ),
    )
  }

  async function triggerPatch(patch: SynthPatch) {
    setSelectedPatchId(patch.id)
    setPlayingPatchId(patch.id)
    setAudioError('')

    try {
      if (!audioContext.current) {
        audioContext.current = new window.AudioContext()
      }
      await playSynthPatch(audioContext.current, patch, 48 + (patch.id * 7) % 25)
    } catch (error) {
      setAudioError(
        `A hang lejátszása nem sikerült: ${error instanceof Error ? error.message : 'ismeretlen hiba'}`,
      )
    } finally {
      window.setTimeout(() => {
        setPlayingPatchId((current) => current === patch.id ? null : current)
      }, 450)
    }
  }

  async function downloadMp3() {
    const patch = patches.find((item) => item.id === selectedPatchId) ?? patches[0]
    if (!patch || isExporting) return

    setIsExporting(true)
    setExportMessage('')

    try {
      const blob = await renderPatchMp3(patch)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `f-hub-${patch.name.toLowerCase().replaceAll(' ', '-')}.mp3`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setExportMessage(`${patch.name} — MP3 letöltve.`)
    } catch (error) {
      setExportMessage(
        `Az MP3 export nem sikerült: ${error instanceof Error ? error.message : 'ismeretlen hiba'}`,
      )
    } finally {
      setIsExporting(false)
    }
  }

  const editingPatch = patches.find((patch) => patch.id === editingPatchId)

  return (
    <main className="soundscape">
      <div className="hero-screen">
      <header className="soundscape-header">
        <a className="brand" href="#home" aria-label="F-HUB kezdőlap">
          f<span>-</span>hub
        </a>
        <a className="lab-link" href="#sound-lab">SOUND LAB <span aria-hidden="true">↓</span></a>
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
            aria-label="Lila, térhatású over-ear fejhallgató"
          >
            <defs>
              <linearGradient id="band" x1="52" x2="312" y1="70" y2="250">
                <stop stopColor="#e2bbff" />
                <stop offset=".48" stopColor="#a969ff" />
                <stop offset="1" stopColor="#7541dc" />
              </linearGradient>
              <linearGradient id="cup" x1="82" x2="288" y1="130" y2="265">
                <stop stopColor="#f4a8df" />
                <stop offset=".5" stopColor="#bd78f5" />
                <stop offset="1" stopColor="#8549dc" />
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
                d="M75 180v-18C75 91 122 42 180 42s105 49 105 120v18"
                fill="none"
                stroke="#241538"
                strokeLinecap="round"
                strokeWidth="39"
              />
              <path
                d="M75 178v-16C75 91 122 42 180 42s105 49 105 120v16"
                fill="none"
                stroke="url(#band)"
                strokeLinecap="round"
                strokeWidth="28"
              />
              <path
                d="M111 150v-20c0-47 28-77 69-77s69 30 69 77v20"
                fill="none"
                stroke="#38244f"
                strokeLinecap="round"
                strokeWidth="14"
              />
              <path d="M135 76c12-10 26-15 40-16" fill="none" stroke="#f6ddff" strokeLinecap="round" strokeWidth="6" />
              <path d="M78 146h35v123H82c-20 0-36-16-36-36v-50c0-20 13-37 32-37Z" transform="translate(12 7)" fill="#513071" />
              <path d="M282 146h-35v123h31c20 0 36-16 36-36v-50c0-20-13-37-32-37Z" transform="translate(-12 7)" fill="#513071" />
              <path d="M78 146h35v123H82c-20 0-36-16-36-36v-50c0-20 13-37 32-37Z" fill="url(#cup)" />
              <path d="M282 146h-35v123h31c20 0 36-16 36-36v-50c0-20-13-37-32-37Z" fill="url(#cup)" />
              <path d="M87 162h19v96H87c-8 0-14-7-14-15v-66c0-8 6-15 14-15Z" fill="url(#pad)" strokeWidth="7" />
              <path d="M273 162h-19v96h19c8 0 14-7 14-15v-66c0-8-6-15-14-15Z" fill="url(#pad)" strokeWidth="7" />
              <path d="M81 157v18m198-18v18" fill="none" stroke="#ffe2ff" strokeLinecap="round" strokeWidth="5" />
              <path d="M52 238v-29m256 29v-29" fill="none" stroke="#f7c3ef" strokeLinecap="round" strokeWidth="4" opacity=".8" />
            </g>
            <g fill="none" stroke="#f3d9ff" strokeWidth="3">
              <circle cx="62" cy="198" r="16" opacity=".7" />
              <circle cx="62" cy="198" r="9" opacity=".4" />
              <circle cx="62" cy="198" r="4" fill="#d8b5ff" stroke="none" />
              <circle cx="298" cy="198" r="16" opacity=".7" />
              <circle cx="298" cy="198" r="9" opacity=".4" />
              <circle cx="298" cy="198" r="4" fill="#d8b5ff" stroke="none" />
            </g>
            <path d="M50 248h17m226 0h17" fill="none" stroke="#ffe1fa" strokeLinecap="round" strokeWidth="3" opacity=".72" />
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
      </div>

      <section className="synth-lab" id="sound-lab">
        <div className="lab-heading">
          <div>
            <p className="lab-kicker">F-HUB / RANDOM LAB</p>
            <h1>Véletlenből hang.</h1>
            <p className="lab-description">
              Minden frissítés új hangokat kever ki. Indíts egy padot, aztán formáld a sajátodra.
            </p>
          </div>
          <button className="randomize-button" type="button" onClick={randomizePatches}>
            <span aria-hidden="true">↻</span> ÚJ HANGOK
          </button>
        </div>

        <div className="patch-grid">
          {patches.map((patch, index) => (
            <article
              className={`patch-card${playingPatchId === patch.id ? ' patch-active' : ''}${selectedPatchId === patch.id ? ' patch-selected' : ''}`}
              key={patch.id}
            >
              <button
                className="patch-trigger"
                type="button"
                onClick={() => void triggerPatch(patch)}
                aria-label={`${patch.name}, ${WAVEFORM_LABELS[patch.waveform]} hang lejátszása`}
              >
                <span className="patch-number">PATCH {String(index + 1).padStart(2, '0')}</span>
                <WaveformIcon waveform={patch.waveform} />
                <strong>{patch.name}</strong>
                <span className="patch-wave">{WAVEFORM_LABELS[patch.waveform]}</span>
              </button>
              <button
                className="patch-settings"
                type="button"
                onClick={() => {
                  setSelectedPatchId(patch.id)
                  setEditingPatchId((current) => current === patch.id ? null : patch.id)
                }}
                aria-label={`${patch.name} hangbeállításai`}
                aria-expanded={editingPatchId === patch.id}
              >
                <SettingsIcon />
              </button>
            </article>
          ))}
        </div>

        {editingPatch && (
          <section className="parameter-panel" aria-label={`${editingPatch.name} hangbeállításai`}>
            <div className="parameter-heading">
              <div>
                <p className="panel-kicker">
                  PATCH {String(editingPatch.id).padStart(2, '0')} / {WAVEFORM_LABELS[editingPatch.waveform]}
                </p>
                <h2>{editingPatch.name}</h2>
              </div>
              <button
                className="close-panel"
                type="button"
                onClick={() => setEditingPatchId(null)}
                aria-label="Beállítások bezárása"
              >
                ×
              </button>
            </div>
            <div className="parameter-grid">
              {getParameterSet(editingPatch.waveform).map((key) => {
                const spec = PARAMETER_SPECS[key]
                return (
                  <label className="parameter-control" key={key}>
                    <span className="parameter-label">
                      <span>{spec.label}</span>
                      <output>{formatParameter(key, editingPatch.parameters[key])}</output>
                    </span>
                    {key === 'delayBeats' ? (
                      <select
                        value={editingPatch.parameters[key]}
                        onChange={(event) =>
                          updateParameter(editingPatch.id, key, Number(event.currentTarget.value))
                        }
                      >
                        <option value={1}>1/4 note</option>
                        <option value={2}>1/2 note</option>
                      </select>
                    ) : (
                      <input
                        type="range"
                        min={spec.min}
                        max={spec.max}
                        step={spec.step}
                        value={editingPatch.parameters[key]}
                        onChange={(event) =>
                          updateParameter(editingPatch.id, key, Number(event.currentTarget.value))
                        }
                      />
                    )}
                  </label>
                )
              })}
            </div>
          </section>
        )}

        <div className="export-bar">
          <div>
            <p className="export-kicker">A KIVÁLASZTOTT PATCHBŐL</p>
            <p className="export-copy">8 hangos loop · MP3 · 192 kbps</p>
          </div>
          <button
            className="export-button"
            type="button"
            onClick={() => void downloadMp3()}
            disabled={isExporting}
          >
            {isExporting ? 'RENDERELÉS…' : '↓ MP3 LETÖLTÉSE'}
          </button>
        </div>
        {exportMessage && <p className="export-message" role="status">{exportMessage}</p>}
      </section>
    </main>
  )
}

function WaveformIcon({ waveform }: { waveform: SynthPatch['waveform'] }) {
  const paths: Record<SynthPatch['waveform'], string> = {
    sine: 'M2 20c6 0 6-16 12-16s6 16 12 16 6-16 12-16 6 16 12 16',
    triangle: 'M2 20 14 4l12 16L38 4l12 16',
    sawtooth: 'M2 20 14 4v16L26 4v16L38 4v16L50 4',
    pulse: 'M2 20h8V4h14v16h8V4h18',
    wavetable: 'M2 12c4-13 8 13 12 0s8-13 12 0 8 13 12 0 8-13 12 0',
  }

  return (
    <svg className="waveform-icon" viewBox="0 0 54 24" aria-hidden="true">
      <path d={paths[waveform]} />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16M4 17h16" />
      <circle cx="9" cy="7" r="2" />
      <circle cx="15" cy="17" r="2" />
    </svg>
  )
}

export default App
