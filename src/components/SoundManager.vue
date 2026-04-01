<script setup lang="ts">
import { ref } from 'vue'
import { useSoundStore, BUILTIN_SOUNDS, type SlotId } from '@/stores/sound'
import AudioEditor from '@/components/AudioEditor.vue'

const sound = useSoundStore()
const open = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
const dragging = ref(false)

// All options for slot selectors (custom only shown if uploaded)
function slotOptions(includeCustom: boolean) {
  return BUILTIN_SOUNDS.filter((s) => s.id !== 'custom' || includeCustom)
}

function handleFile(file: File) {
  if (!file.type.startsWith('audio/') && file.type !== 'video/mp4') return
  sound.uploadSound(file)
  // Auto-assign custom to slot1 if it's still random
  if (sound.slot1 === 'random') sound.slot1 = 'custom'
}

function onFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (file) handleFile(file)
}

function onDrop(e: DragEvent) {
  dragging.value = false
  const file = e.dataTransfer?.files[0]
  if (file) handleFile(file)
}
</script>

<template>
  <div class="sound-manager">
    <button class="section-toggle" @click="open = !open">
      <span>🔊 Som do Alerta</span>
      <div class="toggle-right">
        <span class="slot-preview">{{ sound.slot1Label }} → {{ sound.slot2Label }}</span>
        <span class="toggle-arrow" :class="{ open }">▾</span>
      </div>
    </button>

    <div v-if="open" class="section-body">
      <!-- Volume -->
      <div class="volume-row">
        <span class="field-label">Volume</span>
        <input
          type="range" min="0" max="1" step="0.05"
          :value="sound.volume"
          @input="sound.volume = parseFloat(($event.target as HTMLInputElement).value)"
          class="volume-slider"
        />
        <span class="vol-val">{{ Math.round(sound.volume * 100) }}%</span>
      </div>

      <div class="divider" />

      <!-- Slot 1 -->
      <div class="slot">
        <div class="slot-header">
          <span class="slot-number">1º</span>
          <span class="slot-desc">Toca sempre primeiro</span>
        </div>
        <div class="sound-pills">
          <button
            v-for="opt in slotOptions(!!sound.customUrl)"
            :key="opt.id"
            class="pill"
            :class="{ active: sound.slot1 === opt.id, random: opt.id === 'random' }"
            @click="sound.slot1 = opt.id as SlotId"
          >
            {{ opt.name }}
          </button>
        </div>
      </div>

      <!-- Slot 2 -->
      <div class="slot">
        <div class="slot-header">
          <span class="slot-number">2º</span>
          <span class="slot-desc">Toca em seguida</span>
        </div>
        <div class="sound-pills">
          <button
            v-for="opt in slotOptions(!!sound.customUrl)"
            :key="opt.id"
            class="pill"
            :class="{ active: sound.slot2 === opt.id, random: opt.id === 'random' }"
            @click="sound.slot2 = opt.id as SlotId"
          >
            {{ opt.name }}
          </button>
        </div>
      </div>

      <div class="divider" />

      <!-- Upload -->
      <div class="upload-section">
        <div
          class="drop-zone"
          :class="{ dragging }"
          @dragover.prevent="dragging = true"
          @dragleave="dragging = false"
          @drop.prevent="onDrop"
          @click="fileInput?.click()"
        >
          <span class="drop-icon">⬆</span>
          <span>Arraste um áudio ou <u>clique aqui</u></span>
          <span class="drop-hint">MP3, WAV, OGG, MP4, etc.</span>
          <input ref="fileInput" type="file" accept="audio/*,video/mp4" hidden @change="onFileChange" />
        </div>

        <!-- Uploaded file info -->
        <div v-if="sound.customUrl" class="custom-info">
          <span class="custom-name">📁 {{ sound.customName || 'Som personalizado' }}</span>
          <button class="remove-btn" @click="sound.removeCustom()">✕ remover</button>
        </div>
      </div>

      <!-- Audio editor (trim + normalize) -->
      <AudioEditor v-if="sound.customUrl" />

      <!-- Test -->
      <button class="test-btn" @click="sound.playAlert()">▶ Testar sequência</button>
    </div>
  </div>
</template>

<style scoped>
.sound-manager {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
  background: var(--bg-card);
}

.section-toggle {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.85rem 1.2rem;
  background: transparent;
  color: var(--text);
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  border: none;
}

.section-toggle:hover {
  background: var(--bg-surface);
}

.toggle-right {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.slot-preview {
  font-size: 0.72rem;
  color: var(--text-muted);
  max-width: 180px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.toggle-arrow {
  font-size: 1.1rem;
  transition: transform 0.25s ease;
  color: var(--text-muted);
  flex-shrink: 0;
}

.toggle-arrow.open {
  transform: rotate(180deg);
}

.section-body {
  padding: 0 1.2rem 1.2rem;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  border-top: 1px solid var(--border);
}

.volume-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding-top: 0.9rem;
}

.field-label {
  font-size: 0.78rem;
  color: var(--text-muted);
  min-width: 4rem;
}

.volume-slider {
  flex: 1;
  accent-color: var(--accent);
  cursor: pointer;
}

.vol-val {
  font-size: 0.78rem;
  color: var(--text-muted);
  min-width: 2.5rem;
  text-align: right;
}

.divider {
  height: 1px;
  background: var(--border);
  margin: 0 -0.2rem;
}

/* ── Slot ── */
.slot {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.slot-header {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
}

.slot-number {
  font-size: 1rem;
  font-weight: 900;
  color: var(--accent);
  min-width: 1.6rem;
}

.slot-desc {
  font-size: 0.72rem;
  color: var(--text-muted);
}

.sound-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.pill {
  padding: 0.3rem 0.8rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 500;
  cursor: pointer;
  border: 1px solid var(--border);
  background: var(--bg-surface);
  color: var(--text-muted);
  transition: background 0.15s, color 0.15s, border-color 0.15s;
  white-space: nowrap;
}

.pill:hover {
  border-color: var(--accent);
  color: var(--text);
}

.pill.active {
  background: var(--accent-dim);
  border-color: var(--accent);
  color: var(--accent);
  font-weight: 700;
}

.pill.random {
  border-style: dashed;
}

.pill.random.active {
  border-style: dashed;
}

/* ── Upload ── */
.upload-section {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.drop-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  padding: 1rem;
  border: 2px dashed var(--border);
  border-radius: 10px;
  cursor: pointer;
  font-size: 0.78rem;
  color: var(--text-muted);
  text-align: center;
  transition: border-color 0.2s, background 0.2s;
}

.drop-zone:hover,
.drop-zone.dragging {
  border-color: var(--accent);
  background: var(--accent-dim);
  color: var(--text);
}

.drop-icon {
  font-size: 1.3rem;
}

.drop-hint {
  font-size: 0.68rem;
  opacity: 0.6;
}

.custom-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.4rem 0.8rem;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 8px;
}

.custom-name {
  font-size: 0.8rem;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.remove-btn {
  font-size: 0.72rem;
  color: var(--accent);
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
  margin-left: 0.5rem;
}

.remove-btn:hover {
  text-decoration: underline;
}

.test-btn {
  align-self: center;
  padding: 0.45rem 1.5rem;
  background: var(--bg-surface);
  color: var(--text-muted);
  border: 1px solid var(--border);
  border-radius: 8px;
  font-size: 0.82rem;
  cursor: pointer;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}

.test-btn:hover {
  background: var(--accent-dim);
  color: var(--accent);
  border-color: var(--accent);
}
</style>
