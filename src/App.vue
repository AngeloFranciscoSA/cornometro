<script setup lang="ts">
import { watch } from 'vue'
import { useTimerStore } from '@/stores/timer'
import { useSoundStore } from '@/stores/sound'
import SkullCharacter from '@/components/SkullCharacter.vue'
import TimerDisplay from '@/components/TimerDisplay.vue'
import TimeInput from '@/components/TimeInput.vue'
import TimerControls from '@/components/TimerControls.vue'
import SoundManager from '@/components/SoundManager.vue'
import ThemePicker from '@/components/ThemePicker.vue'
import ObsIntegration from '@/components/ObsIntegration.vue'

const timer = useTimerStore()
const sound = useSoundStore()

// Fire alert when timer finishes
watch(
  () => timer.state,
  (newState) => {
    if (newState === 'finished') sound.playAlert()
  },
)

function onTimeUpdate(h: number, m: number, s: number) {
  timer.setTime(h, m, s)
}
</script>

<template>
  <div class="app">
    <header class="app-header">
      <h1 class="logo">
        <span class="logo-icon">💀</span>
        Cornômetro
      </h1>
      <p class="tagline">A caveira que conta o seu tempo</p>
    </header>

    <main class="app-main">
      <!-- Skull character -->
      <section class="skull-section">
        <SkullCharacter :state="timer.state" :is-urgent="timer.isUrgent" />
      </section>

      <!-- Timer display -->
      <section class="display-section">
        <TimerDisplay
          :hours="timer.displayHours"
          :minutes="timer.displayMinutes"
          :seconds="timer.displaySeconds"
          :state="timer.state"
          :is-urgent="timer.isUrgent"
        />

        <!-- Progress bar -->
        <div v-if="timer.state !== 'idle' && timer.totalSeconds > 0" class="progress-bar">
          <div class="progress-fill" :style="{ width: `${timer.progress * 100}%` }" />
        </div>
      </section>

      <!-- Time input (only when not running) -->
      <section v-if="timer.state === 'idle' || timer.state === 'paused'" class="input-section">
        <TimeInput
          :model-h="timer.displayHours"
          :model-m="timer.displayMinutes"
          :model-s="timer.displaySeconds"
          @update="onTimeUpdate"
        />
      </section>

      <!-- Controls -->
      <section class="controls-section">
        <TimerControls
          :state="timer.state"
          :has-time="timer.totalSeconds > 0"
          @start="timer.start"
          @pause="timer.pause"
          @reset="timer.reset"
        />
      </section>

      <!-- Settings panels -->
      <section class="settings-section">
        <SoundManager />
        <ObsIntegration />
        <ThemePicker />
      </section>
    </main>

    <footer class="app-footer">
      <span>⚰️ Cornômetro — contando pra você</span>
    </footer>
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg);
}

.app-header {
  text-align: center;
  padding: 2rem 1rem 0.5rem;
}

.logo {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-size: clamp(1.6rem, 6vw, 2.4rem);
  font-weight: 900;
  letter-spacing: 0.05em;
  color: var(--text);
  text-transform: uppercase;
  margin: 0;
}

.logo-icon {
  font-size: 1em;
  filter: drop-shadow(0 0 8px var(--accent-glow));
}

.tagline {
  margin-top: 0.3rem;
  font-size: 0.8rem;
  color: var(--text-muted);
  letter-spacing: 0.06em;
}

.app-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
  padding: 1rem 1rem 2rem;
  max-width: 520px;
  width: 100%;
  margin: 0 auto;
}

.skull-section {
  padding-top: 0.5rem;
}

.display-section {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.progress-bar {
  width: 100%;
  max-width: 320px;
  height: 4px;
  background: var(--bg-surface);
  border-radius: 2px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 2px;
  box-shadow: 0 0 8px var(--accent-glow);
  transition: width 1s linear;
}

.input-section {
  width: 100%;
}

.controls-section {
  width: 100%;
  display: flex;
  justify-content: center;
}

.settings-section {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.app-footer {
  text-align: center;
  padding: 1rem;
  font-size: 0.72rem;
  color: var(--text-muted);
  border-top: 1px solid var(--border);
}
</style>
