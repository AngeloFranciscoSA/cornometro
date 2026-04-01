import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface Theme {
  id: string
  name: string
  description: string
  emoji: string
  vars: Record<string, string>
}

export const THEMES: Theme[] = [
  {
    id: 'caveira',
    name: 'Caveira Clássica',
    description: 'Gótico sombrio',
    emoji: '💀',
    vars: {
      '--bg': '#0a0a0a',
      '--bg-card': '#121212',
      '--bg-surface': '#1c1c1c',
      '--text': '#e0dbd4',
      '--text-muted': '#5a5550',
      '--accent': '#c0392b',
      '--accent-dim': 'rgba(192,57,43,0.25)',
      '--accent-glow': 'rgba(192,57,43,0.5)',
      '--border': '#2a2520',
      '--skull-fill': '#d4cdc4',
      '--skull-detail': '#a09890',
      '--timer-digit': '#e0dbd4',
      '--btn-danger': '#7f1d1d',
    },
  },
  {
    id: 'neon',
    name: 'Neon Ossos',
    description: 'Cyberpunk brilhante',
    emoji: '⚡',
    vars: {
      '--bg': '#04040f',
      '--bg-card': '#080818',
      '--bg-surface': '#0e0e26',
      '--text': '#c8c8f0',
      '--text-muted': '#3a3a7a',
      '--accent': '#00e5ff',
      '--accent-dim': 'rgba(0,229,255,0.15)',
      '--accent-glow': 'rgba(0,229,255,0.6)',
      '--border': '#1a1a40',
      '--skull-fill': '#a8a8d8',
      '--skull-detail': '#6868c0',
      '--timer-digit': '#00e5ff',
      '--btn-danger': '#1a1a3a',
    },
  },
  {
    id: 'calavera',
    name: 'Calavera Festival',
    description: 'Dia dos Mortos',
    emoji: '🌺',
    vars: {
      '--bg': '#150626',
      '--bg-card': '#1e0a38',
      '--bg-surface': '#280d4a',
      '--text': '#fff3e0',
      '--text-muted': '#9a6ab0',
      '--accent': '#ff6b35',
      '--accent-dim': 'rgba(255,107,53,0.2)',
      '--accent-glow': 'rgba(255,107,53,0.55)',
      '--border': '#4a1880',
      '--skull-fill': '#fff3e0',
      '--skull-detail': '#cc88ff',
      '--timer-digit': '#ff6b35',
      '--btn-danger': '#3d0d1a',
    },
  },
  {
    id: 'mgs3',
    name: 'Snake Eater',
    description: 'Metal Gear Solid 3',
    emoji: '🐍',
    vars: {
      '--bg': '#050e07',
      '--bg-card': '#091408',
      '--bg-surface': '#0f1e0d',
      '--text': '#78b04a',
      '--text-muted': '#375c20',
      '--accent': '#d48a1a',
      '--accent-dim': 'rgba(212,138,26,0.18)',
      '--accent-glow': 'rgba(212,138,26,0.55)',
      '--border': '#1a2e12',
      '--skull-fill': '#5a7040',
      '--skull-detail': '#3a5028',
      '--timer-digit': '#d48a1a',
      '--btn-danger': '#2a1008',
    },
  },
  {
    id: 'osso',
    name: 'Osso Branco',
    description: 'Limpo e frio',
    emoji: '🦴',
    vars: {
      '--bg': '#f5f2ee',
      '--bg-card': '#ede9e4',
      '--bg-surface': '#e0dbd4',
      '--text': '#1a1714',
      '--text-muted': '#8a8580',
      '--accent': '#2d3748',
      '--accent-dim': 'rgba(45,55,72,0.15)',
      '--accent-glow': 'rgba(45,55,72,0.3)',
      '--border': '#ccc6be',
      '--skull-fill': '#c8c0b8',
      '--skull-detail': '#9a9088',
      '--timer-digit': '#1a1714',
      '--btn-danger': '#c53030',
    },
  },
]

export const useThemeStore = defineStore('theme', () => {
  const currentId = ref('caveira')

  const current = computed((): Theme => THEMES.find((t) => t.id === currentId.value) ?? THEMES[0]!)


  function apply(id: string) {
    const theme = THEMES.find((t) => t.id === id)
    if (!theme) return
    currentId.value = id
    const root = document.documentElement
    Object.entries(theme.vars).forEach(([k, v]) => root.style.setProperty(k, v))
  }

  // Init on store creation
  apply('caveira')

  return { currentId, current, THEMES, apply }
})
