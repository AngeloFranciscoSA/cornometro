<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{ modelH: number; modelM: number; modelS: number }>()
const emit = defineEmits<{
  (e: 'update', h: number, m: number, s: number): void
}>()

const h = ref(props.modelH)
const m = ref(props.modelM)
const s = ref(props.modelS)

watch([h, m, s], () => emit('update', h.value, m.value, s.value))

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val))
}

function adjust(field: 'h' | 'm' | 's', delta: number) {
  if (field === 'h') h.value = clamp(h.value + delta, 0, 99)
  else if (field === 'm') m.value = clamp(m.value + delta, 0, 59)
  else s.value = clamp(s.value + delta, 0, 59)
}

function onInput(field: 'h' | 'm' | 's', e: Event) {
  const raw = parseInt((e.target as HTMLInputElement).value) || 0
  if (field === 'h') h.value = clamp(raw, 0, 99)
  else if (field === 'm') m.value = clamp(raw, 0, 59)
  else s.value = clamp(raw, 0, 59)
}

const presets = [
  { label: '1 min', h: 0, m: 1, s: 0 },
  { label: '5 min', h: 0, m: 5, s: 0 },
  { label: '10 min', h: 0, m: 10, s: 0 },
  { label: '30 min', h: 0, m: 30, s: 0 },
  { label: '1 hora', h: 1, m: 0, s: 0 },
]

function applyPreset(p: { h: number; m: number; s: number }) {
  h.value = p.h
  m.value = p.m
  s.value = p.s
}
</script>

<template>
  <div class="time-input">
    <!-- Presets -->
    <div class="presets">
      <button
        v-for="p in presets"
        :key="p.label"
        class="preset-btn"
        @click="applyPreset(p)"
      >
        {{ p.label }}
      </button>
    </div>

    <!-- HH:MM:SS spinners -->
    <div class="spinners">
      <div v-for="[field, val, max, lbl] in [['h', h, 99, 'Horas'], ['m', m, 59, 'Min'], ['s', s, 59, 'Seg']]"
           :key="field"
           class="spinner">
        <button class="spin-btn" @click="adjust(field as 'h'|'m'|'s', 1)">▲</button>
        <div class="spin-field">
          <input
            type="number"
            :value="val"
            :min="0"
            :max="max"
            class="spin-input"
            @input="onInput(field as 'h'|'m'|'s', $event)"
          />
          <span class="spin-label">{{ lbl }}</span>
        </div>
        <button class="spin-btn" @click="adjust(field as 'h'|'m'|'s', -1)">▼</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.time-input {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  justify-content: center;
}

.preset-btn {
  padding: 0.3rem 0.75rem;
  background: var(--bg-surface);
  color: var(--text-muted);
  border: 1px solid var(--border);
  border-radius: 999px;
  font-size: 0.78rem;
  cursor: pointer;
  transition:
    background 0.2s,
    color 0.2s,
    border-color 0.2s;
}

.preset-btn:hover {
  background: var(--accent-dim);
  color: var(--accent);
  border-color: var(--accent);
}

.spinners {
  display: flex;
  gap: 1.5rem;
  align-items: center;
}

.spinner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3rem;
}

.spin-btn {
  width: 2rem;
  height: 1.6rem;
  background: var(--bg-surface);
  color: var(--text-muted);
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 0.7rem;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
  line-height: 1;
}

.spin-btn:hover {
  background: var(--accent-dim);
  color: var(--accent);
  border-color: var(--accent);
}

.spin-field {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
}

.spin-input {
  width: 3.5rem;
  text-align: center;
  background: var(--bg-card);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 1.6rem;
  font-family: 'Courier New', monospace;
  font-weight: 700;
  padding: 0.3rem 0;
  outline: none;
  -moz-appearance: textfield;
}

.spin-input::-webkit-outer-spin-button,
.spin-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
}

.spin-input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-dim);
}

.spin-label {
  font-size: 0.65rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
</style>
