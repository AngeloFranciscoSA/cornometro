<script setup lang="ts">
import type { TimerState } from '@/stores/timer'

defineProps<{
  state: TimerState
  isUrgent: boolean
}>()
</script>

<template>
  <div class="skull-wrap" :class="[`s-${state}`, { urgent: isUrgent }]" aria-hidden="true">
    <img src="/cornomancer.png" alt="Cornomancer" class="cornomancer" />
    <div v-if="state === 'finished'" class="finished-label">CORNO!!!</div>
  </div>
</template>

<style scoped>
.skull-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.cornomancer {
  width: 180px;
  height: 180px;
  object-fit: contain;
  /* remove pure black bg pixels so it blends with any theme */
  mix-blend-mode: lighten;
  filter: drop-shadow(0 0 6px rgba(0, 0, 0, 0.6));
  transform-origin: center bottom;
}

/* ── IDLE: slow float ── */
.s-idle .cornomancer {
  animation: float 3.5s ease-in-out infinite;
}

/* ── PAUSED: slower float, dimmed ── */
.s-paused .cornomancer {
  animation: float 5s ease-in-out infinite;
  opacity: 0.7;
  filter: drop-shadow(0 0 4px rgba(0, 0, 0, 0.4)) grayscale(0.4);
}

/* ── RUNNING: headbob + accent glow on eyes/horns ── */
.s-running .cornomancer {
  animation: headbob 1.2s ease-in-out infinite;
  filter:
    drop-shadow(0 0 14px var(--accent-glow))
    drop-shadow(0 0 6px var(--accent))
    brightness(1.1);
}

/* ── URGENT: frantic + intense glow ── */
.urgent .cornomancer {
  animation: headbob-fast 0.55s ease-in-out infinite !important;
  filter:
    drop-shadow(0 0 22px var(--accent-glow))
    drop-shadow(0 0 10px var(--accent))
    brightness(1.25) !important;
}

/* ── FINISHED: celebration shake + flash ── */
.s-finished .cornomancer {
  animation: celebrate 0.22s ease-in-out infinite alternate;
  filter:
    drop-shadow(0 0 30px var(--accent-glow))
    drop-shadow(0 0 16px var(--accent))
    brightness(1.4);
}

.finished-label {
  margin-top: 0.4rem;
  font-size: 1.6rem;
  font-weight: 900;
  letter-spacing: 0.12em;
  color: var(--accent);
  text-shadow:
    0 0 12px var(--accent-glow),
    0 0 30px var(--accent-dim);
  animation: label-shake 0.18s ease-in-out infinite alternate;
}

/* ── Keyframes ── */
@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-12px); }
}

@keyframes headbob {
  0%, 100% { transform: translateY(0) rotate(-2deg); }
  50% { transform: translateY(-6px) rotate(2deg); }
}

@keyframes headbob-fast {
  0%, 100% { transform: translateY(0) rotate(-5deg) scale(1.02); }
  50% { transform: translateY(-8px) rotate(5deg) scale(1.05); }
}

@keyframes celebrate {
  0% { transform: rotate(-10deg) scale(1.06) translateY(-4px); }
  100% { transform: rotate(10deg) scale(1.12) translateY(4px); }
}

@keyframes label-shake {
  0% { transform: translateX(-4px) skewX(-4deg); }
  100% { transform: translateX(4px) skewX(4deg); }
}
</style>
