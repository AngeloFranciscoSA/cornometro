<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useSoundStore } from '@/stores/sound'

const sound = useSoundStore()
const canvas = ref<HTMLCanvasElement | null>(null)
const isPreviewing = ref(false)

// ── Trim as percentage of total duration ─────────────────
const startPct = computed({
  get: () => (sound.audioDuration > 0 ? (sound.trimStart / sound.audioDuration) * 100 : 0),
  set: (v: number) => {
    sound.trimStart = (Math.min(v, endPct.value - 0.5) / 100) * sound.audioDuration
  },
})

const endPct = computed({
  get: () => (sound.audioDuration > 0 ? (sound.trimEnd / sound.audioDuration) * 100 : 100),
  set: (v: number) => {
    sound.trimEnd = (Math.max(v, startPct.value + 0.5) / 100) * sound.audioDuration
  },
})

const trimDuration = computed(() => Math.max(0, sound.trimEnd - sound.trimStart))

const normLabel = computed(() => {
  const g = sound.normalizationGain
  if (Math.abs(g - 1) < 0.01) return '(já normalizado)'
  if (g > 1) return `(+${((g - 1) * 100).toFixed(0)}%)`
  return `(${((1 - g) * 100).toFixed(0)}% redução)`
})

function fmt(s: number) {
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  const tenths = Math.floor((s % 1) * 10)
  return `${m}:${String(sec).padStart(2, '0')}.${tenths}`
}

// ── Waveform canvas ───────────────────────────────────────
function draw() {
  if (!canvas.value || !sound.waveformPeaks.length) return

  const el = canvas.value
  const dpr = window.devicePixelRatio || 1
  el.width = el.offsetWidth * dpr
  el.height = el.offsetHeight * dpr

  const ctx = el.getContext('2d')!
  ctx.scale(dpr, dpr)

  const w = el.offsetWidth
  const h = el.offsetHeight
  const cs = getComputedStyle(document.documentElement)
  const accent = cs.getPropertyValue('--accent').trim()
  const accentDim = cs.getPropertyValue('--accent-dim').trim()
  const bgSurface = cs.getPropertyValue('--bg-surface').trim()
  const textMuted = cs.getPropertyValue('--text-muted').trim()
  const border = cs.getPropertyValue('--border').trim()

  ctx.fillStyle = bgSurface
  ctx.fillRect(0, 0, w, h)

  const sx = (startPct.value / 100) * w
  const ex = (endPct.value / 100) * w

  // Dim regions outside trim
  ctx.fillStyle = 'rgba(0,0,0,0.45)'
  ctx.fillRect(0, 0, sx, h)
  ctx.fillRect(ex, 0, w - ex, h)

  // Trim region tint
  ctx.fillStyle = accentDim
  ctx.fillRect(sx, 0, ex - sx, h)

  // Waveform bars
  const peaks = sound.waveformPeaks
  const barW = w / peaks.length
  for (let i = 0; i < peaks.length; i++) {
    const x = i * barW
    const barH = Math.max(2, (peaks[i] ?? 0) * (h - 8))
    const pct = (i / peaks.length) * 100
    const inTrim = pct >= startPct.value && pct <= endPct.value
    ctx.globalAlpha = inTrim ? 1 : 0.4
    ctx.fillStyle = inTrim ? accent : textMuted
    ctx.fillRect(x, (h - barH) / 2, Math.max(1, barW - 0.8), barH)
  }
  ctx.globalAlpha = 1

  // Centre line
  ctx.strokeStyle = border
  ctx.lineWidth = 0.5
  ctx.beginPath()
  ctx.moveTo(0, h / 2)
  ctx.lineTo(w, h / 2)
  ctx.stroke()

  // Trim boundary lines
  ctx.strokeStyle = accent
  ctx.lineWidth = 2
  ctx.setLineDash([5, 3])
  ctx.beginPath()
  ctx.moveTo(sx, 0)
  ctx.lineTo(sx, h)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(ex, 0)
  ctx.lineTo(ex, h)
  ctx.stroke()
  ctx.setLineDash([])

  // Triangular handles at top
  ctx.fillStyle = accent
  for (const x of [sx, ex]) {
    ctx.beginPath()
    ctx.moveTo(x - 7, 0)
    ctx.lineTo(x + 7, 0)
    ctx.lineTo(x, 9)
    ctx.closePath()
    ctx.fill()
  }
}

watch(
  [() => sound.waveformPeaks.length, () => sound.trimStart, () => sound.trimEnd],
  () => nextTick(draw),
)

let ro: ResizeObserver | null = null
onMounted(() => {
  if (canvas.value) {
    ro = new ResizeObserver(draw)
    ro.observe(canvas.value)
  }
  nextTick(draw)
})
onUnmounted(() => {
  ro?.disconnect()
  if (isPreviewing.value) stopPreview()
})

// ── Preview ──────────────────────────────────────────────
function startPreview() {
  isPreviewing.value = true
  sound.playPreview()
  const dur = trimDuration.value * 1000
  if (dur > 0) setTimeout(() => { isPreviewing.value = false }, dur + 300)
}

function stopPreview() {
  sound.stopPreview()
  isPreviewing.value = false
}

function togglePreview() {
  if (isPreviewing.value) stopPreview()
  else startPreview()
}

function onStartInput(e: Event) {
  startPct.value = parseFloat((e.target as HTMLInputElement).value)
}

function onEndInput(e: Event) {
  endPct.value = parseFloat((e.target as HTMLInputElement).value)
}

function resetTrim() {
  sound.trimStart = 0
  sound.trimEnd = sound.audioDuration
}
</script>

<template>
  <div class="audio-editor" v-if="sound.waveformPeaks.length">
    <!-- Header -->
    <div class="ed-header">
      <span class="ed-title">Cortar Áudio</span>
      <span class="ed-duration">{{ fmt(trimDuration) }} / {{ fmt(sound.audioDuration) }}</span>
    </div>

    <!-- Waveform -->
    <canvas ref="canvas" class="waveform" />

    <!-- Trim sliders -->
    <div class="sliders">
      <div class="slider-row">
        <span class="sl-lbl">▶ Início</span>
        <input
          type="range"
          class="sl"
          min="0"
          :max="endPct - 0.5"
          step="0.1"
          :value="startPct"
          @input="onStartInput"
        />
        <span class="sl-time">{{ fmt(sound.trimStart) }}</span>
      </div>

      <div class="slider-row">
        <span class="sl-lbl">⏹ Fim</span>
        <input
          type="range"
          class="sl"
          :min="startPct + 0.5"
          max="100"
          step="0.1"
          :value="endPct"
          @input="onEndInput"
        />
        <span class="sl-time">{{ fmt(sound.trimEnd) }}</span>
      </div>
    </div>

    <!-- Footer controls -->
    <div class="ed-footer">
      <div class="left-actions">
        <button class="btn-preview" :class="{ active: isPreviewing }" @click="togglePreview">
          {{ isPreviewing ? '⏹ Parar' : '▶ Ouvir corte' }}
        </button>
        <button class="btn-reset" @click="resetTrim">↺ Reset</button>
      </div>

      <label class="norm-toggle">
        <input type="checkbox" v-model="sound.normalizationEnabled" />
        <span>Normalizar <em>{{ normLabel }}</em></span>
      </label>
    </div>
  </div>

  <div v-else-if="sound.customUrl && !sound.waveformPeaks.length" class="ed-loading">
    Analisando áudio…
  </div>
</template>

<style scoped>
.audio-editor {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding: 0.9rem;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  margin-top: 0.5rem;
}

.ed-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.ed-title {
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.ed-duration {
  font-size: 0.75rem;
  font-family: 'Courier New', monospace;
  color: var(--accent);
}

.waveform {
  width: 100%;
  height: 72px;
  border-radius: 6px;
  display: block;
}

.sliders {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.slider-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.sl-lbl {
  font-size: 0.7rem;
  color: var(--text-muted);
  min-width: 4rem;
  text-align: right;
}

.sl {
  flex: 1;
  accent-color: var(--accent);
  cursor: pointer;
}

.sl-time {
  font-size: 0.7rem;
  font-family: 'Courier New', monospace;
  color: var(--text);
  min-width: 4rem;
  text-align: right;
}

.ed-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.left-actions {
  display: flex;
  gap: 0.4rem;
}

.btn-preview,
.btn-reset {
  padding: 0.35rem 0.85rem;
  border-radius: 6px;
  font-size: 0.78rem;
  cursor: pointer;
  border: 1px solid var(--border);
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}

.btn-preview {
  background: var(--bg-card);
  color: var(--text);
}

.btn-preview:hover,
.btn-preview.active {
  background: var(--accent-dim);
  border-color: var(--accent);
  color: var(--accent);
}

.btn-reset {
  background: transparent;
  color: var(--text-muted);
}

.btn-reset:hover {
  color: var(--text);
  border-color: var(--text-muted);
}

.norm-toggle {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  cursor: pointer;
  font-size: 0.75rem;
  color: var(--text-muted);
  user-select: none;
}

.norm-toggle input {
  accent-color: var(--accent);
  cursor: pointer;
}

.norm-toggle em {
  font-style: normal;
  color: var(--accent);
  font-size: 0.68rem;
}

.ed-loading {
  padding: 0.5rem 0;
  text-align: center;
  font-size: 0.78rem;
  color: var(--text-muted);
  animation: pulse 1s ease-in-out infinite alternate;
}

@keyframes pulse {
  from { opacity: 0.5; }
  to { opacity: 1; }
}
</style>
