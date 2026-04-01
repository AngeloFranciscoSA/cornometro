import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type TimerState = 'idle' | 'running' | 'paused' | 'finished'

export const useTimerStore = defineStore('timer', () => {
  const totalSeconds = ref(0)
  const remainingSeconds = ref(0)
  const state = ref<TimerState>('idle')
  let intervalId: ReturnType<typeof setInterval> | null = null

  const displayHours = computed(() => Math.floor(remainingSeconds.value / 3600))
  const displayMinutes = computed(() => Math.floor((remainingSeconds.value % 3600) / 60))
  const displaySeconds = computed(() => remainingSeconds.value % 60)

  const progress = computed(() =>
    totalSeconds.value === 0 ? 0 : 1 - remainingSeconds.value / totalSeconds.value,
  )

  const isUrgent = computed(
    () =>
      state.value === 'running' &&
      totalSeconds.value > 0 &&
      remainingSeconds.value <= Math.min(30, totalSeconds.value * 0.1),
  )

  function setTime(h: number, m: number, s: number) {
    if (state.value === 'running') return
    const total = h * 3600 + m * 60 + s
    totalSeconds.value = total
    remainingSeconds.value = total
    state.value = 'idle'
  }

  function start() {
    if (remainingSeconds.value === 0 || state.value === 'running') return
    state.value = 'running'
    intervalId = setInterval(tick, 1000)
  }

  function pause() {
    if (state.value !== 'running') return
    clearInterval(intervalId!)
    intervalId = null
    state.value = 'paused'
  }

  function reset() {
    clearInterval(intervalId!)
    intervalId = null
    remainingSeconds.value = totalSeconds.value
    state.value = totalSeconds.value > 0 ? 'idle' : 'idle'
  }

  function tick() {
    if (remainingSeconds.value <= 1) {
      remainingSeconds.value = 0
      clearInterval(intervalId!)
      intervalId = null
      state.value = 'finished'
    } else {
      remainingSeconds.value--
    }
  }

  return {
    totalSeconds,
    remainingSeconds,
    state,
    displayHours,
    displayMinutes,
    displaySeconds,
    progress,
    isUrgent,
    setTime,
    start,
    pause,
    reset,
  }
})
