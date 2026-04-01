import { defineStore } from 'pinia'
import { ref, shallowRef, computed } from 'vue'

export type BuiltinSoundId = 'sino' | 'trompete' | 'campainhas' | 'none'
export type SlotId = BuiltinSoundId | 'custom' | 'random'

export interface SoundOption {
  id: SlotId
  name: string
  description: string
}

export const BUILTIN_SOUNDS: SoundOption[] = [
  { id: 'random',     name: '🎲 Aleatório',     description: 'Sorteia a cada vez' },
  { id: 'sino',       name: 'Sino dos Cornos',  description: 'Badalo solene' },
  { id: 'trompete',   name: 'Trompete Épico',   description: 'Fanfarra dramática' },
  { id: 'campainhas', name: 'Campainhas',        description: 'Sinos delicados' },
  { id: 'none',       name: 'Silêncio',          description: 'Sem som' },
]

// Approximate duration of each builtin sound (seconds)
const DURATIONS: Record<BuiltinSoundId, number> = {
  sino:       2.3,
  trompete:   1.2,
  campainhas: 1.8,
  none:       0,
}

const WAVEFORM_POINTS = 300

export const useSoundStore = defineStore('sound', () => {
  // Two alert slots — 'random' means pick randomly at play time
  const slot1 = ref<SlotId>('random')
  const slot2 = ref<SlotId>('random')

  const customUrl = ref<string | null>(null)
  const customName = ref('')
  const volume = ref(0.7)

  // Audio buffer for custom uploads
  const audioBuffer = shallowRef<AudioBuffer | null>(null)
  const audioDuration = ref(0)
  const waveformPeaks = ref<number[]>([])
  const trimStart = ref(0)
  const trimEnd = ref(0)
  const normalizationEnabled = ref(true)
  const normalizationGain = ref(1)

  // Preview refs
  let previewCtx: AudioContext | null = null
  let previewSource: AudioBufferSourceNode | null = null

  // ── Helpers ──────────────────────────────────────────────

  /** Resolve 'random' to a concrete id; never returns 'none' unless all fail */
  function resolveRandom(): BuiltinSoundId | 'custom' {
    const pool: (BuiltinSoundId | 'custom')[] = ['sino', 'trompete', 'campainhas']
    if (customUrl.value) pool.push('custom')
    return pool[Math.floor(Math.random() * pool.length)]!
  }

  function resolveSlot(id: SlotId): BuiltinSoundId | 'custom' {
    if (id === 'random') return resolveRandom()
    return id
  }

  function durationOf(id: BuiltinSoundId | 'custom'): number {
    if (id === 'custom') return Math.max(0, trimEnd.value - trimStart.value)
    return DURATIONS[id]
  }

  // ── Upload ───────────────────────────────────────────────
  async function uploadSound(file: File) {
    if (customUrl.value) URL.revokeObjectURL(customUrl.value)
    customUrl.value = URL.createObjectURL(file)
    customName.value = file.name.replace(/\.[^.]+$/, '')

    const arrayBuffer = await file.arrayBuffer()
    const ctx = new AudioContext()
    let buffer: AudioBuffer
    try {
      buffer = await ctx.decodeAudioData(arrayBuffer)
    } finally {
      await ctx.close()
    }

    audioBuffer.value = buffer
    audioDuration.value = buffer.duration
    trimStart.value = 0
    trimEnd.value = buffer.duration
    waveformPeaks.value = computePeaks(buffer)
    normalizationGain.value = computeNormGain(buffer)
  }

  function removeCustom() {
    stopPreview()
    if (customUrl.value) URL.revokeObjectURL(customUrl.value)
    customUrl.value = null
    customName.value = ''
    audioBuffer.value = null
    waveformPeaks.value = []
    audioDuration.value = 0
    if (slot1.value === 'custom') slot1.value = 'random'
    if (slot2.value === 'custom') slot2.value = 'random'
  }

  // ── Audio analysis ───────────────────────────────────────
  function computeNormGain(buffer: AudioBuffer): number {
    let peak = 0
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const data = buffer.getChannelData(c)
      for (let i = 0; i < data.length; i++) {
        const abs = Math.abs(data[i]!)
        if (abs > peak) peak = abs
      }
    }
    return peak > 0 ? Math.min(0.891 / peak, 4) : 1
  }

  function computePeaks(buffer: AudioBuffer): number[] {
    const ch = buffer.numberOfChannels
    const len = buffer.length
    const step = Math.max(1, Math.floor(len / WAVEFORM_POINTS))
    const peaks: number[] = []
    for (let i = 0; i < WAVEFORM_POINTS; i++) {
      let max = 0
      for (let j = 0; j < step; j++) {
        const idx = i * step + j
        if (idx >= len) break
        for (let c = 0; c < ch; c++) {
          const abs = Math.abs(buffer.getChannelData(c)[idx]!)
          if (abs > max) max = abs
        }
      }
      peaks.push(max)
    }
    return peaks
  }

  // ── Playback ─────────────────────────────────────────────

  /** Play the two-slot sequence when timer ends */
  function playAlert() {
    const id1 = resolveSlot(slot1.value)
    const id2 = resolveSlot(slot2.value)

    const dur1 = durationOf(id1)
    playSingle(id1)

    if (id2 !== 'none') {
      // wait for slot1 to finish, then play slot2
      setTimeout(() => playSingle(id2), dur1 * 1000 + 150)
    }
  }

  /** Play for preview (stores refs so it can be stopped) */
  function playPreview() {
    stopPreview()
    if (!audioBuffer.value) return
    const ctx = new AudioContext()
    const src = ctx.createBufferSource()
    src.buffer = audioBuffer.value
    const g = ctx.createGain()
    g.gain.setValueAtTime(
      normalizationEnabled.value ? normalizationGain.value * volume.value : volume.value,
      ctx.currentTime,
    )
    src.connect(g)
    g.connect(ctx.destination)
    const dur = trimEnd.value - trimStart.value
    src.start(0, trimStart.value, dur > 0 ? dur : undefined)
    src.onended = () => ctx.close().catch(() => {})
    previewCtx = ctx
    previewSource = src
  }

  function stopPreview() {
    try { previewSource?.stop() } catch { /* already stopped */ }
    previewSource = null
    previewCtx?.close().catch(() => {})
    previewCtx = null
  }

  function playSingle(id: BuiltinSoundId | 'custom') {
    if (id === 'none') return
    if (id === 'custom') { playCustom(); return }
    playGenerated(id)
  }

  function playCustom() {
    if (!audioBuffer.value) return
    const ctx = new AudioContext()
    const src = ctx.createBufferSource()
    src.buffer = audioBuffer.value
    const g = ctx.createGain()
    g.gain.setValueAtTime(
      normalizationEnabled.value ? normalizationGain.value * volume.value : volume.value,
      ctx.currentTime,
    )
    src.connect(g)
    g.connect(ctx.destination)
    const dur = trimEnd.value - trimStart.value
    src.start(0, trimStart.value, dur > 0 ? dur : undefined)
    src.onended = () => ctx.close().catch(() => {})
  }

  function playGenerated(id: BuiltinSoundId) {
    const ctx = new AudioContext()
    const g = ctx.createGain()
    g.connect(ctx.destination)
    g.gain.setValueAtTime(volume.value * 0.4, ctx.currentTime)
    if (id === 'sino') playSino(ctx, g)
    else if (id === 'trompete') playTrompete(ctx, g)
    else if (id === 'campainhas') playCampainhas(ctx, g)
  }

  function playSino(ctx: AudioContext, dest: AudioNode) {
    const t = ctx.currentTime
    ;[0, 0.6, 1.2].forEach((offset) => {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.connect(env); env.connect(dest)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(880, t + offset)
      osc.frequency.exponentialRampToValueAtTime(440, t + offset + 0.8)
      env.gain.setValueAtTime(0.8, t + offset)
      env.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.9)
      osc.start(t + offset); osc.stop(t + offset + 1)
    })
  }

  function playTrompete(ctx: AudioContext, dest: AudioNode) {
    const t = ctx.currentTime
    const notes = [
      { freq: 523, start: 0,    dur: 0.15 },
      { freq: 659, start: 0.15, dur: 0.15 },
      { freq: 784, start: 0.30, dur: 0.15 },
      { freq: 1047,start: 0.45, dur: 0.60 },
    ]
    notes.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.connect(env); env.connect(dest)
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(freq, t + start)
      env.gain.setValueAtTime(0, t + start)
      env.gain.linearRampToValueAtTime(0.5, t + start + 0.02)
      env.gain.setValueAtTime(0.5, t + start + dur - 0.05)
      env.gain.linearRampToValueAtTime(0, t + start + dur)
      osc.start(t + start); osc.stop(t + start + dur + 0.1)
    })
  }

  function playCampainhas(ctx: AudioContext, dest: AudioNode) {
    const t = ctx.currentTime
    const freqs = [1047, 1319, 1568, 2093, 1568, 1319, 1047]
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.connect(env); env.connect(dest)
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, t + i * 0.18)
      env.gain.setValueAtTime(0.6, t + i * 0.18)
      env.gain.exponentialRampToValueAtTime(0.001, t + i * 0.18 + 0.5)
      osc.start(t + i * 0.18); osc.stop(t + i * 0.18 + 0.6)
    })
  }

  // ── Computed labels for display ──────────────────────────
  const slot1Label = computed(() => slotLabel(slot1.value))
  const slot2Label = computed(() => slotLabel(slot2.value))

  function slotLabel(id: SlotId): string {
    if (id === 'custom') return customName.value || 'Som personalizado'
    return BUILTIN_SOUNDS.find((s) => s.id === id)?.name ?? id
  }

  return {
    slot1,
    slot2,
    slot1Label,
    slot2Label,
    customUrl,
    customName,
    volume,
    audioBuffer,
    audioDuration,
    waveformPeaks,
    trimStart,
    trimEnd,
    normalizationEnabled,
    normalizationGain,
    BUILTIN_SOUNDS,
    uploadSound,
    removeCustom,
    playAlert,
    playPreview,
    stopPreview,
  }
})
