export type Waveform = 'sine' | 'triangle' | 'sawtooth' | 'pulse' | 'wavetable'

export type SynthPatch = {
  id: number
  name: string
  waveform: Waveform
  parameters: Record<SynthParameter, number>
}

export const WAVEFORM_LABELS: Record<Waveform, string> = {
  sine: 'SINE',
  triangle: 'TRIANGLE',
  sawtooth: 'SAW',
  pulse: 'PULSE',
  wavetable: 'WAVETABLE',
}

export const PARAMETER_SPECS = {
  attack: { label: 'Attack', min: 0.01, max: 1.5, step: 0.01, unit: 's' },
  decay: { label: 'Decay', min: 0.03, max: 1.8, step: 0.01, unit: 's' },
  sustain: { label: 'Sustain', min: 0.05, max: 1, step: 0.01, unit: '%' },
  release: { label: 'Release', min: 0.05, max: 2, step: 0.01, unit: 's' },
  cutoff: { label: 'Filter cutoff', min: 250, max: 12000, step: 10, unit: 'Hz' },
  resonance: { label: 'Resonance', min: 0.5, max: 14, step: 0.1, unit: 'Q' },
  detune: { label: 'Detune', min: -35, max: 35, step: 1, unit: 'ct' },
  harmonics: { label: 'Harmonics', min: 4, max: 30, step: 1, unit: '' },
  morph: { label: 'Table morph', min: 0, max: 1, step: 0.01, unit: '%' },
  width: { label: 'Pulse width', min: 0.15, max: 0.85, step: 0.01, unit: '%' },
  unison: { label: 'Unison voices', min: 1, max: 12, step: 1, unit: '' },
  spread: { label: 'Stereo spread', min: 0, max: 100, step: 1, unit: '%' },
  reverb: { label: 'Reverb mix', min: 0, max: 1, step: 0.01, unit: '%' },
  delay: { label: 'Echo feedback', min: 0, max: 1, step: 0.01, unit: '%' },
  delayBeats: { label: 'Echo timing', min: 1, max: 2, step: 1, unit: 'beat' },
} as const

export type SynthParameter = keyof typeof PARAMETER_SPECS

const PARAMETER_SETS: Record<Waveform, readonly SynthParameter[]> = {
  sine: [
    'attack',
    'release',
    'cutoff',
    'detune',
    'unison',
    'spread',
    'reverb',
    'delay',
    'delayBeats',
  ],
  triangle: [
    'attack',
    'decay',
    'sustain',
    'release',
    'detune',
    'unison',
    'spread',
    'reverb',
    'delay',
    'delayBeats',
  ],
  sawtooth: [
    'attack',
    'decay',
    'sustain',
    'release',
    'cutoff',
    'resonance',
    'unison',
    'spread',
    'reverb',
    'delay',
    'delayBeats',
  ],
  pulse: [
    'attack',
    'decay',
    'sustain',
    'release',
    'width',
    'cutoff',
    'resonance',
    'unison',
    'spread',
    'reverb',
    'delay',
    'delayBeats',
  ],
  wavetable: [
    'attack',
    'decay',
    'sustain',
    'release',
    'harmonics',
    'morph',
    'cutoff',
    'resonance',
    'detune',
    'unison',
    'spread',
    'reverb',
    'delay',
    'delayBeats',
  ],
}

const PATCH_NAMES: Record<Waveform, readonly string[]> = {
  sine: ['Soft Signal', 'Glass Tone', 'Low Orbit', 'Pure Current'],
  triangle: ['Velvet Arc', 'Warm Drift', 'Slow Bloom', 'Cloudform'],
  sawtooth: ['Neon Saw', 'Afterglow', 'Velvet Edge', 'Night Drive'],
  pulse: ['Phase Runner', 'Thin Air', 'Static Bloom', 'Soft Circuit'],
  wavetable: ['Morphfield', 'Violet Table', 'Spectral Drift', 'Open Current'],
}

const WAVEFORMS = Object.keys(WAVEFORM_LABELS) as Waveform[]
const PARAMETER_KEYS = Object.keys(PARAMETER_SPECS) as SynthParameter[]

function randomBetween(min: number, max: number, step: number) {
  const steps = Math.floor((max - min) / step)
  return Number((min + Math.floor(Math.random() * (steps + 1)) * step).toFixed(2))
}

function randomParameter(key: SynthParameter) {
  const { min, max, step } = PARAMETER_SPECS[key]
  if (key === 'delayBeats') {
    return Math.random() < 0.5 ? 1 : 2
  }
  if (key === 'unison') {
    return randomBetween(min, Math.min(7, max), step)
  }
  if (key === 'reverb' || key === 'delay') {
    return Math.random() < 0.18 ? 0 : randomBetween(0.22, max, step)
  }
  if (key === 'spread') return randomBetween(18, max, step)
  return randomBetween(min, max, step)
}

export function createRandomPatches(): SynthPatch[] {
  return Array.from({ length: 8 }, (_, index) => {
    const waveform = WAVEFORMS[Math.floor(Math.random() * WAVEFORMS.length)]
    const names = PATCH_NAMES[waveform]
    return {
      id: index + 1,
      name: names[Math.floor(Math.random() * names.length)],
      waveform,
      parameters: Object.fromEntries(
        PARAMETER_KEYS.map((key) => [key, randomParameter(key)]),
      ) as Record<SynthParameter, number>,
    }
  })
}

export function getParameterSet(waveform: Waveform) {
  return PARAMETER_SETS[waveform]
}

export function formatParameter(key: SynthParameter, value: number) {
  const unit = PARAMETER_SPECS[key].unit
  if (key === 'delayBeats') {
    return value === 1 ? '1/4 note' : '1/2 note'
  }
  if (key === 'cutoff' && value >= 1000) {
    return `${(value / 1000).toFixed(1)} kHz`
  }
  if (
    key === 'sustain' ||
    key === 'morph' ||
    key === 'width' ||
    key === 'reverb' ||
    key === 'delay'
  ) {
    return `${Math.round(value * 100)}%`
  }
  if (key === 'spread') {
    return `${Math.round(value)}%`
  }
  if (key === 'harmonics') {
    return String(Math.round(value))
  }
  if (key === 'unison') {
    return `${Math.round(value)} voice${value === 1 ? '' : 's'}`
  }
  return `${value.toFixed(key === 'resonance' ? 1 : 2)}${unit ? ` ${unit}` : ''}`
}

function createPeriodicWave(context: BaseAudioContext, patch: SynthPatch) {
  const parameters = patch.parameters
  const count = patch.waveform === 'pulse' ? 30 : Math.round(parameters.harmonics)
  const real = new Float32Array(count + 1)
  const imaginary = new Float32Array(count + 1)

  for (let harmonic = 1; harmonic <= count; harmonic += 1) {
    if (patch.waveform === 'pulse') {
      const width = parameters.width
      real[harmonic] = (2 * Math.sin(Math.PI * harmonic * width)) / (Math.PI * harmonic)
      imaginary[harmonic] =
        (2 * (1 - Math.cos(Math.PI * harmonic * width))) / (Math.PI * harmonic)
    } else {
      const morph = parameters.morph
      const amplitude = 1 / Math.pow(harmonic, 1 + morph * 1.5)
      const phase = morph * Math.PI * harmonic
      real[harmonic] = Math.sin(phase) * amplitude
      imaginary[harmonic] = Math.cos(phase) * amplitude
    }
  }

  return context.createPeriodicWave(real, imaginary)
}

const impulseCache = new WeakMap<BaseAudioContext, AudioBuffer>()
const reverbBusCache = new WeakMap<AudioNode, GainNode>()

function createImpulse(context: BaseAudioContext) {
  const cachedImpulse = impulseCache.get(context)
  if (cachedImpulse) return cachedImpulse

  const seconds = 5.5
  const frames = Math.floor(context.sampleRate * seconds)
  const impulse = context.createBuffer(2, frames, context.sampleRate)
  const earlyReflections = [
    [0.019, 0.62],
    [0.032, 0.49],
    [0.047, 0.37],
    [0.061, 0.29],
    [0.089, 0.22],
    [0.124, 0.16],
  ]

  for (let channel = 0; channel < impulse.numberOfChannels; channel += 1) {
    const data = impulse.getChannelData(channel)
    for (let index = 0; index < frames; index += 1) {
      const time = index / context.sampleRate
      const fade = Math.exp(-time * 0.52) * Math.pow(1 - index / frames, 1.4)
      data[index] = (Math.random() * 2 - 1) * fade * 0.72
    }

    for (const [time, gain] of earlyReflections) {
      const offset = Math.floor((time + channel * 0.006) * context.sampleRate)
      data[offset] += gain * (channel === 0 ? 1 : 0.86)
    }
  }

  impulseCache.set(context, impulse)
  return impulse
}

function scheduleVoice(
  context: BaseAudioContext,
  output: AudioNode,
  patch: SynthPatch,
  startAt: number,
  midiNote: number,
  noteLength: number,
  level = 1,
  cutoffScale = 1,
) {
  const { parameters } = patch
  const voiceBus = context.createGain()
  const envelope = context.createGain()
  const unisonCount = Math.max(1, Math.min(12, Math.round(parameters.unison)))
  const oscillators: OscillatorNode[] = []
  const periodicWave =
    patch.waveform === 'wavetable' || patch.waveform === 'pulse'
      ? createPeriodicWave(context, patch)
      : null

  for (let index = 0; index < unisonCount; index += 1) {
    const oscillator = context.createOscillator()
    const filter = context.createBiquadFilter()
    const voiceGain = context.createGain()
    const panner = context.createStereoPanner()
    const spreadPosition =
      unisonCount === 1 ? 0 : (index / (unisonCount - 1)) * 2 - 1

    if (periodicWave) {
      oscillator.setPeriodicWave(periodicWave)
    } else {
      oscillator.type =
        patch.waveform === 'triangle' || patch.waveform === 'sawtooth'
          ? patch.waveform
          : 'sine'
    }

    oscillator.frequency.value = 440 * Math.pow(2, (midiNote - 69) / 12)
    oscillator.detune.value = parameters.detune + spreadPosition * parameters.spread
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(
      Math.max(100, parameters.cutoff * cutoffScale),
      startAt,
    )
    filter.Q.setValueAtTime(parameters.resonance, startAt)
    voiceGain.gain.value = 1
    panner.pan.value = spreadPosition * (parameters.spread / 100)

    oscillator.connect(filter)
    filter.connect(voiceGain)
    voiceGain.connect(panner)
    panner.connect(voiceBus)
    oscillator.start(startAt)
    oscillators.push(oscillator)
  }

  const attack = Math.max(0.005, parameters.attack)
  const decay = Math.max(0.005, parameters.decay)
  const sustain = Math.max(0.001, parameters.sustain)
  const release = Math.max(0.03, parameters.release)
  const peak = (0.58 * level) / unisonCount
  const sustainAt = startAt + attack + decay
  const releaseAt = sustainAt + noteLength

  envelope.gain.setValueAtTime(0.0001, startAt)
  envelope.gain.linearRampToValueAtTime(peak, startAt + attack)
  envelope.gain.linearRampToValueAtTime(peak * sustain, sustainAt)
  envelope.gain.setValueAtTime(peak * sustain, releaseAt)
  envelope.gain.exponentialRampToValueAtTime(0.0001, releaseAt + release)

  voiceBus.connect(envelope)

  const reverbAmount = Math.max(0, Math.min(1, parameters.reverb))
  const dry = context.createGain()
  dry.gain.value = Math.sqrt(1 - reverbAmount)
  envelope.connect(dry)
  dry.connect(output)

  if (reverbAmount > 0) {
    let reverbInput = reverbBusCache.get(output)
    if (!reverbInput) {
      reverbInput = context.createGain()
      const preDelay = context.createDelay(0.12)
      const convolver = context.createConvolver()
      const damping = context.createBiquadFilter()
      const wet = context.createGain()
      preDelay.delayTime.value = 0.032
      convolver.buffer = createImpulse(context)
      damping.type = 'lowpass'
      damping.frequency.value = 7600
      wet.gain.value = Math.sqrt(reverbAmount)
      reverbInput.connect(preDelay)
      preDelay.connect(convolver)
      convolver.connect(damping)
      damping.connect(wet)
      wet.connect(output)
      reverbBusCache.set(output, reverbInput)
    }
    envelope.connect(reverbInput)
  }

  const stopAt = releaseAt + release + 0.05
  for (const oscillator of oscillators) {
    oscillator.stop(stopAt)
  }
}

const TEMPO = 82

export async function playSynthPatch(
  context: AudioContext,
  patch: SynthPatch,
  midiNote: number,
) {
  await context.resume()
  const output = context.createGain()
  output.gain.value = 0.42
  output.connect(context.destination)
  const startAt = context.currentTime + 0.015
  scheduleVoice(context, output, patch, startAt, midiNote, 0.18)

  const echoCount =
    patch.parameters.delay > 0
      ? Math.max(1, Math.round(2 + patch.parameters.delay * 3))
      : 0
  const echoInterval = (60 / TEMPO) * patch.parameters.delayBeats
  for (let echo = 1; echo <= echoCount; echo += 1) {
    scheduleVoice(
      context,
      output,
      patch,
      startAt + echoInterval * echo,
      midiNote,
      0.18,
      Math.pow(0.25 + patch.parameters.delay * 0.48, echo),
      Math.pow(0.7, echo),
    )
  }
}

function toPcm16(sample: number) {
  const clipped = Math.max(-1, Math.min(1, sample))
  return clipped < 0 ? clipped * 32768 : clipped * 32767
}

export async function renderPatchMp3(patch: SynthPatch) {
  const sampleRate = 44100
  const notes = [60, 64, 67, 72, 69, 67, 64, 62]
  const interval = 0.38
  const echoCount =
    patch.parameters.delay > 0
      ? Math.max(1, Math.round(2 + patch.parameters.delay * 3))
      : 0
  const echoInterval = (60 / TEMPO) * patch.parameters.delayBeats
  const lastNoteAt = 0.06 + (notes.length - 1) * interval
  const echoTail = echoCount * echoInterval
  const reverbTail = patch.parameters.reverb > 0 ? 5.5 : 0
  const duration =
    lastNoteAt +
    echoTail +
    patch.parameters.attack +
    patch.parameters.decay +
    patch.parameters.release +
    reverbTail +
    0.5
  const frameCount = Math.ceil(sampleRate * duration)
  const offline = new OfflineAudioContext(2, frameCount, sampleRate)
  const output = offline.createGain()
  output.gain.value = 0.48
  output.connect(offline.destination)

  notes.forEach((note, index) => {
    const startAt = 0.06 + index * interval
    scheduleVoice(offline, output, patch, startAt, note, 0.2)

    for (let echo = 1; echo <= echoCount; echo += 1) {
      scheduleVoice(
        offline,
        output,
        patch,
        startAt + echoInterval * echo,
        note,
        0.2,
        Math.pow(0.25 + patch.parameters.delay * 0.48, echo),
        Math.pow(0.7, echo),
      )
    }
  })

  const rendered = await offline.startRendering()
  const { Mp3Encoder } = await import('@breezystack/lamejs')
  const encoder = new Mp3Encoder(2, sampleRate, 192)
  const left = rendered.getChannelData(0)
  const right = rendered.getChannelData(1)
  const blockSize = 1152
  const chunks: Uint8Array[] = []

  for (let offset = 0; offset < left.length; offset += blockSize) {
    const length = Math.min(blockSize, left.length - offset)
    const leftBlock = new Int16Array(length)
    const rightBlock = new Int16Array(length)

    for (let index = 0; index < length; index += 1) {
      leftBlock[index] = toPcm16(left[offset + index])
      rightBlock[index] = toPcm16(right[offset + index])
    }

    const encoded = encoder.encodeBuffer(leftBlock, rightBlock)
    if (encoded.length > 0) {
      chunks.push(encoded)
    }
  }

  const finalChunk = encoder.flush()
  if (finalChunk.length > 0) {
    chunks.push(finalChunk)
  }

  const totalLength = chunks.reduce((total, chunk) => total + chunk.length, 0)
  const mp3 = new Uint8Array(totalLength)
  let writeOffset = 0
  for (const chunk of chunks) {
    mp3.set(chunk, writeOffset)
    writeOffset += chunk.length
  }

  return new Blob([mp3], { type: 'audio/mpeg' })
}
