<script setup lang="ts">
import type { TimerState } from '@/stores/timer'

defineProps<{
  state: TimerState
  hasTime: boolean
}>()

const emit = defineEmits<{
  (e: 'start'): void
  (e: 'pause'): void
  (e: 'reset'): void
}>()
</script>

<template>
  <div class="controls">
    <!-- Start / Resume -->
    <button
      v-if="state === 'idle' || state === 'paused'"
      class="btn btn-primary"
      :disabled="!hasTime"
      @click="emit('start')"
    >
      <span class="btn-icon">▶</span>
      {{ state === 'paused' ? 'Continuar' : 'Iniciar' }}
    </button>

    <!-- Pause -->
    <button v-if="state === 'running'" class="btn btn-secondary" @click="emit('pause')">
      <span class="btn-icon">⏸</span>
      Pausar
    </button>

    <!-- Reset -->
    <button
      v-if="state !== 'idle'"
      class="btn btn-ghost"
      @click="emit('reset')"
    >
      <span class="btn-icon">↺</span>
      Resetar
    </button>

    <!-- Finished message -->
    <div v-if="state === 'finished'" class="alert-text">
      TEMPO ESGOTADO!
    </div>
  </div>
</template>

<style scoped>
.controls {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.7rem 2.2rem;
  border-radius: 10px;
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  cursor: pointer;
  border: 2px solid transparent;
  transition:
    transform 0.1s,
    box-shadow 0.2s,
    background 0.2s,
    opacity 0.2s;
  min-width: 10rem;
  justify-content: center;
}

.btn:active {
  transform: scale(0.96);
}

.btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--accent);
  color: #fff;
  box-shadow: 0 4px 20px var(--accent-dim);
}

.btn-primary:not(:disabled):hover {
  box-shadow: 0 4px 28px var(--accent-glow);
  transform: translateY(-1px);
}

.btn-secondary {
  background: var(--bg-surface);
  color: var(--text);
  border-color: var(--border);
}

.btn-secondary:hover {
  background: var(--bg-card);
  border-color: var(--accent);
  color: var(--accent);
}

.btn-ghost {
  background: transparent;
  color: var(--text-muted);
  border-color: var(--border);
}

.btn-ghost:hover {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-dim);
}

.btn-icon {
  font-size: 0.9em;
}

.alert-text {
  font-size: 1.1rem;
  font-weight: 900;
  letter-spacing: 0.15em;
  color: var(--accent);
  text-shadow: 0 0 16px var(--accent-glow);
  animation: pulse-text 0.5s ease-in-out infinite alternate;
}

@keyframes pulse-text {
  from {
    opacity: 0.7;
  }
  to {
    opacity: 1;
  }
}
</style>
