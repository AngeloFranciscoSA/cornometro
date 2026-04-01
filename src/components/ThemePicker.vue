<script setup lang="ts">
import { ref } from 'vue'
import { useThemeStore, THEMES } from '@/stores/theme'

const theme = useThemeStore()
const open = ref(false)
</script>

<template>
  <div class="theme-picker">
    <button class="section-toggle" @click="open = !open">
      <span>🎨 Tema</span>
      <span class="current-theme">{{ theme.current.emoji }} {{ theme.current.name }}</span>
      <span class="toggle-arrow" :class="{ open }">▾</span>
    </button>

    <div v-if="open" class="section-body">
      <div class="themes-grid">
        <button
          v-for="t in THEMES"
          :key="t.id"
          class="theme-card"
          :class="{ active: theme.currentId === t.id }"
          @click="theme.apply(t.id)"
        >
          <span class="theme-emoji">{{ t.emoji }}</span>
          <div class="theme-info">
            <div class="theme-name">{{ t.name }}</div>
            <div class="theme-desc">{{ t.description }}</div>
          </div>
          <span v-if="theme.currentId === t.id" class="check">✓</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.theme-picker {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
  background: var(--bg-card);
}

.section-toggle {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.6rem;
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

.current-theme {
  flex: 1;
  text-align: left;
  color: var(--text-muted);
  font-size: 0.82rem;
  font-weight: 400;
}

.toggle-arrow {
  font-size: 1.1rem;
  transition: transform 0.25s ease;
  color: var(--text-muted);
}

.toggle-arrow.open {
  transform: rotate(180deg);
}

.section-body {
  padding: 0.9rem 1.2rem 1.2rem;
  border-top: 1px solid var(--border);
}

.themes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 0.6rem;
}

.theme-card {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.7rem 0.9rem;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  cursor: pointer;
  text-align: left;
  transition:
    border-color 0.15s,
    background 0.15s;
  position: relative;
}

.theme-card:hover {
  border-color: var(--accent);
  background: var(--accent-dim);
}

.theme-card.active {
  border-color: var(--accent);
  background: var(--accent-dim);
}

.theme-emoji {
  font-size: 1.4rem;
  flex-shrink: 0;
}

.theme-info {
  flex: 1;
  min-width: 0;
}

.theme-name {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text);
}

.theme-card.active .theme-name {
  color: var(--accent);
}

.theme-desc {
  font-size: 0.7rem;
  color: var(--text-muted);
  margin-top: 0.1rem;
}

.check {
  font-size: 0.85rem;
  color: var(--accent);
  font-weight: 700;
  flex-shrink: 0;
}
</style>
