<script setup lang="ts">
import { computed } from 'vue'
import type { TimerState } from '@/stores/timer'

const props = defineProps<{
  hours: number
  minutes: number
  seconds: number
  state: TimerState
  isUrgent: boolean
}>()

const pad = (n: number) => String(n).padStart(2, '0')

const hh = computed(() => pad(props.hours))
const mm = computed(() => pad(props.minutes))
const ss = computed(() => pad(props.seconds))

const showHours = computed(() => props.hours > 0)
</script>

<template>
  <div class="timer-display" :class="[`t-${state}`, { urgent: isUrgent }]">
    <span v-if="showHours" class="digit">{{ hh }}</span>
    <span v-if="showHours" class="sep">:</span>
    <span class="digit">{{ mm }}</span>
    <span class="sep">:</span>
    <span class="digit">{{ ss }}</span>
  </div>
</template>

<style scoped>
.timer-display {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.1em;
  font-variant-numeric: tabular-nums;
  font-family: 'Courier New', 'Consolas', monospace;
  font-weight: 700;
  font-size: clamp(3.5rem, 14vw, 6rem);
  color: var(--timer-digit);
  letter-spacing: 0.02em;
  line-height: 1;
  user-select: none;
}

.digit {
  display: inline-block;
  min-width: 2ch;
  text-align: center;
  transition: color 0.3s ease;
}

.sep {
  opacity: 0.5;
  margin-bottom: 0.1em;
}

/* Running: sep blink */
.t-running .sep {
  animation: blink 1s step-end infinite;
}

/* Urgent: accent color + pulse */
.urgent .digit {
  color: var(--accent);
  animation: digit-pulse 0.5s ease-in-out infinite alternate;
  text-shadow: 0 0 20px var(--accent-glow);
}

/* Finished: flash */
.t-finished .digit {
  color: var(--accent);
  animation: digit-flash 0.3s ease-in-out infinite alternate;
  text-shadow: 0 0 30px var(--accent-glow);
}

@keyframes blink {
  0%,
  100% {
    opacity: 0.5;
  }
  50% {
    opacity: 0;
  }
}

@keyframes digit-pulse {
  from {
    opacity: 0.7;
  }
  to {
    opacity: 1;
  }
}

@keyframes digit-flash {
  from {
    text-shadow: 0 0 10px var(--accent-glow);
  }
  to {
    text-shadow:
      0 0 30px var(--accent-glow),
      0 0 60px var(--accent-dim);
  }
}
</style>
