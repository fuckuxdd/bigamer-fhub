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
  reverb: { label: 'Reverb mix', min: 0, max: 0.8, step: 0.01, unit: '%' },
  delay: { label: 'Delay mix', min: 0, max: 0.8, step: 0.01, unit: '%' },
} as const

export type SynthParameter = keyof typeof PARAMETER_SPECS

const PARAMETER_SETS: Record<Waveform, readonly SynthParameter[]> = {
  sine: ['attack', 'release', 'cutoff', 'detune', 'reverb', 'delay'],
  triangle: ['attack', 'decay', 'sustain', 'release', 'detune', 'reverb', 'delay'],
  sawtooth: [
    'attack',
    'decay',
    'sustain',
    'release',
    'cutoff',
    'resonance',
    'reverb',
    'delay',
  ],
  pulse: [
    'attack',
    'decay',
    'sustain',
    'release',
    'width',
    'cutoff',
    'resonance',
    'delay',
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
    'reverb',
    'delay',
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
  if (key === 'reverb' || key === 'delay') {
    return Math.random() < 0.28 ? 0 : randomBetween(0.12, max, step)
  }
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
  if (key === 'cutoff' && value >= 1000) {
    return `${(value / 1000).toFixed(1)} kHz`
  }
  if (key === 'sustain' || key === 'morph' || key === 'width' || key === 'reverb' || key === 'delay') {
    return `${Math.round(value * 100)}%`
  }
  if (key === 'harmonics') {
    return String(Math.round(value))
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

function createImpulse(context: BaseAudioContext) {
  const seconds = 1.6
  const frames = Math.floor(context.sampleRate * seconds)
  const impulse = context.createBuffer(2, frames, context.sampleRate)

  for (let channel = 0; channel < impulse.numberOfChannels; channel += 1) {
    const data = impulse.getChannelData(channel)
    for (let index = 0; index < frames; index += 1) {
      const fade = Math.pow(1 - index / frames, 3.5)
      data[index] = (Math.random() * 2 - 1) * fade
    }
  }

  return impulse
}

function scheduleVoice(
  context: BaseAudioContext,
  output: AudioNode,
  patch: SynthPatch,
  startAt: number,
  midiNote: number,
  noteLength: number,
) {
  const { parameters } = patch
  const oscillator = context.createOscillator()
  const filter = context.createBiquadFilter()
  const envelope = context.createGain()

  if (patch.waveform === 'wavetable' || patch.waveform === 'pulse') {
    oscillator.setPeriodicWave(createPeriodicWave(context, patch))
  } else {
    oscillator.type = patch.waveform
  }

  oscillator.frequency.value = 440 * Math.pow(2, (midiNote - 69) / 12)
  oscillator.detune.value = parameters.detune
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(parameters.cutoff, startAt)
  filter.Q.setValueAtTime(parameters.resonance, startAt)

  const attack = Math.max(0.005, parameters.attack)
  const decay = Math.max(0.005, parameters.decay)
  const sustain = Math.max(0.001, parameters.sustain)
  const release = Math.max(0.03, parameters.release)
  const peak = 0.58
  const sustainAt = startAt + attack + decay
  const releaseAt = sustainAt + noteLength

  envelope.gain.setValueAtTime(0.0001, startAt)
  envelope.gain.linearRampToValueAtTime(peak, startAt + attack)
  envelope.gain.linearRampToValueAtTime(peak * sustain, sustainAt)
  envelope.gain.setValueAtTime(peak * sustain, releaseAt)
  envelope.gain.exponentialRampToValueAtTime(0.0001, releaseAt + release)

  oscillator.connect(filter)
  filter.connect(envelope)
  envelope.connect(output)

  if (parameters.delay > 0) {
    const delay = context.createDelay(1.2)
    const feedback = context.createGain()
    const wet = context.createGain()
    delay.delayTime.value = 0.24
    feedback.gain.value = Math.min(0.58, 0.16 + parameters.delay * 0.4)
    wet.gain.value = parameters.delay
    envelope.connect(delay)
    delay.connect(wet)
    wet.connect(output)
    delay.connect(feedback)
    feedback.connect(delay)
  }

  if (parameters.reverb > 0) {
    const reverb = context.createConvolver()
    const wet = context.createGain()
    reverb.buffer = createImpulse(context)
    wet.gain.value = parameters.reverb
    envelope.connect(reverb)
    reverb.connect(wet)
    wet.connect(output)
  }

  oscillator.start(startAt)
  oscillator.stop(releaseAt + release + 0.05)
}

export async function playSynthPatch(
  context: AudioContext,
  patch: SynthPatch,
  midiNote: number,
) {
  await context.resume()
  const output = context.createGain()
  output.gain.value = 0.42
  output.connect(context.destination)
  scheduleVoice(context, output, patch, context.currentTime + 0.015, midiNote, 0.18)
}

function toPcm16(sample: number) {
  const clipped = Math.max(-1, Math.min(1, sample))
  return clipped < 0 ? clipped * 32768 : clipped * 32767
}

export async function renderPatchMp3(patch: SynthPatch) {
  const sampleRate = 44100
  const notes = [60, 64, 67, 72, 69, 67, 64, 62]
  const interval = 0.38
  const duration =
    notes.length * interval + patch.parameters.release + patch.parameters.delay * 2 + 2
  const frameCount = Math.ceil(sampleRate * duration)
  const offline = new OfflineAudioContext(2, frameCount, sampleRate)
  const output = offline.createGain()
  output.gain.value = 0.48
  output.connect(offline.destination)

  notes.forEach((note, index) => {
    scheduleVoice(offline, output, patch, 0.06 + index * interval, note, 0.2)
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
