# 💀 Cornômetro

Um cronômetro temático baseado no **Cornomancer** — a caveira que recruta os cornos do mundo. Configure o tempo, escolha seus alertas e deixe ele contar pra você.

---

## Funcionalidades

- **Countdown** com horas, minutos e segundos
- **Atalhos de preset**: 1 min, 5 min, 10 min, 30 min, 1 hora
- **Personagem animado**: o Cornomancer reage ao estado do timer (idle, rodando, urgência, finalizado)
- **Sequência de alertas em dois slots**
  - 1º som toca ao fim, seguido do 2º som
  - Cada slot pode ser fixado em um som específico ou em modo **Aleatório** (sorteia a cada disparo)
  - Se nenhum for fixado, ambos tocam aleatoriamente
- **Sons embutidos**: Sino dos Cornos, Trompete Épico, Campainhas, Silêncio
- **Upload de áudio personalizado**: MP3, WAV, OGG, MP4 e outros formatos suportados pelo navegador
- **Editor de áudio**:
  - Visualização de waveform em canvas (HiDPI)
  - Corte por início e fim com sliders
  - Normalização de volume por pico (-1 dBFS), com toggle e indicador de ganho aplicado
  - Prévia do trecho cortado
- **5 temas visuais** via pacotes de CSS custom properties:
  | Tema | Vibe |
  |---|---|
  | 💀 Caveira Clássica | Gótico sombrio (padrão) |
  | ⚡ Neon Ossos | Cyberpunk azul |
  | 🌺 Calavera Festival | Dia dos Mortos |
  | 🐍 Snake Eater | Metal Gear Solid 3 |
  | 🦴 Osso Branco | Minimalista claro |

---

## Stack

- [Vue 3](https://vuejs.org/) + Composition API
- [Pinia](https://pinia.vuejs.org/) para estado global
- [Tailwind CSS v4](https://tailwindcss.com/) + CSS custom properties para temas
- [WaveSurfer.js](https://wavesurfer.xyz/) *(instalado)*
- [Howler.js](https://howlerjs.com/) *(instalado)*
- Web Audio API para síntese e análise dos sons embutidos
- [Vite](https://vite.dev/) + [TypeScript](https://www.typescriptlang.org/)

---

## Deploy — GitHub Pages

O projeto está configurado para deploy automático via GitHub Actions ao fazer push na branch `main`.

### Primeira vez

1. Crie o repositório no GitHub com o nome **`cornometro`**
2. Suba o código:
   ```sh
   git init
   git add .
   git commit -m "feat: cornômetro inicial"
   git remote add origin https://github.com/<seu-usuario>/cornometro.git
   git push -u origin main
   ```
3. No repositório, vá em **Settings → Pages** e defina:
   - **Source**: `GitHub Actions`
4. O próximo push na `main` fará o deploy automaticamente.

O site está disponível em: **https://angelofranciscosa.github.io/cornometro/**

---

## OBS Integration — Relay (Cloudflare Workers)

Para que a integração com OBS funcione a partir do GitHub Pages é necessário um relay WebSocket gratuito no Cloudflare Workers.

### Deploy do relay (uma vez só)

1. Crie uma conta em [cloudflare.com](https://cloudflare.com) se não tiver
2. Instale o Wrangler:
   ```sh
   npm install -g wrangler
   wrangler login
   ```
3. Entre na pasta e faça o deploy:
   ```sh
   cd relay
   npm install
   npm run deploy
   ```
4. Copie a URL gerada (ex: `wss://cornometro-relay.SEU_NOME.workers.dev`)
5. No app, abra **OBS Integration → Via Relay** e cole a URL

### Bridge local (quem usa o OBS roda isso)

```sh
cd obs-bridge
npm install
node obs-bridge.js <codigo-da-sala> [senha-obs]
```

O código da sala aparece no app em **OBS Integration → Via Relay → Código da sala**.

### Fluxo completo

```
OBS → obs-bridge.js (local) → Cloudflare Worker (relay) → Browser (GitHub Pages)
```

---

## Setup

```sh
npm install
```

### Desenvolvimento

```sh
npm run dev
```

### Build para produção

```sh
npm run build
```

### Type-check

```sh
npm run type-check
```

### Testes

```sh
npm run test:unit
```

### Lint

```sh
npm run lint
```

---

## Adicionando novos temas

Cada tema é um objeto no array `THEMES` em `src/stores/theme.ts`. Basta adicionar uma nova entrada com o conjunto de CSS custom properties:

```ts
{
  id: 'meu-tema',
  name: 'Meu Tema',
  description: 'Descrição curta',
  emoji: '🔥',
  vars: {
    '--bg': '#...',
    '--bg-card': '#...',
    '--bg-surface': '#...',
    '--text': '#...',
    '--text-muted': '#...',
    '--accent': '#...',
    '--accent-dim': 'rgba(...)',
    '--accent-glow': 'rgba(...)',
    '--border': '#...',
    '--skull-fill': '#...',
    '--skull-detail': '#...',
    '--timer-digit': '#...',
    '--btn-danger': '#...',
  },
}
```

O tema aparece automaticamente no seletor da interface.
