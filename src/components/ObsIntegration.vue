<script setup lang="ts">
import { useObsStore } from '@/stores/obs'

const obs = useObsStore()

const statusLabel: Record<string, string> = {
  disconnected: 'Desconectado',
  connecting:   'Conectando…',
  connected:    'Conectado',
  error:        'Erro',
}

const open = defineModel<boolean>('open', { default: false })

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v))
}
function adjH(d: number) { obs.triggerH = clamp(obs.triggerH + d, 0, 99) }
function adjM(d: number) { obs.triggerM = clamp(obs.triggerM + d, 0, 59) }
function adjS(d: number) { obs.triggerS = clamp(obs.triggerS + d, 0, 59) }
function onH(e: Event) { obs.triggerH = clamp(parseInt((e.target as HTMLInputElement).value) || 0, 0, 99) }
function onM(e: Event) { obs.triggerM = clamp(parseInt((e.target as HTMLInputElement).value) || 0, 0, 59) }
function onS(e: Event) { obs.triggerS = clamp(parseInt((e.target as HTMLInputElement).value) || 0, 0, 59) }

async function copyCmd() {
  await navigator.clipboard.writeText(obs.bridgeCmd)
}
</script>

<template>
  <div class="obs-panel">
    <!-- Header -->
    <button class="section-toggle" @click="open = !open">
      <span class="toggle-left">
        <span class="status-dot" :class="obs.status" />
        OBS Integration
      </span>
      <div class="toggle-right">
        <span v-if="obs.status === 'connected' && obs.mode === 'relay' && obs.bridgeConnected"
              class="badge green">bridge ativa</span>
        <span v-else-if="obs.status === 'connected' && obs.mode === 'relay' && !obs.bridgeConnected"
              class="badge yellow">aguardando bridge</span>
        <span v-else-if="obs.status === 'connected' && obs.mode === 'direct'"
              class="badge green">ao vivo</span>
        <span class="toggle-arrow" :class="{ open }">▾</span>
      </div>
    </button>

    <div v-if="open" class="section-body">

      <!-- Mode selector -->
      <div class="mode-row">
        <button class="mode-btn" :class="{ active: obs.mode === 'relay' }"
                @click="obs.mode = 'relay'; obs.disconnect()">
          🌐 Via Relay
          <span class="mode-hint">funciona de qualquer lugar</span>
        </button>
        <button class="mode-btn" :class="{ active: obs.mode === 'direct' }"
                @click="obs.mode = 'direct'; obs.disconnect()">
          🔌 Direto
          <span class="mode-hint">só funciona localmente</span>
        </button>
      </div>

      <div class="divider" />

      <!-- ── RELAY MODE ── -->
      <template v-if="obs.mode === 'relay'">
        <div class="group">
          <div class="group-title">1. Configure o relay</div>
          <div class="field">
            <label class="field-label">URL do Cloudflare Worker</label>
            <input v-model="obs.relayUrl" class="text-input"
                   placeholder="wss://cornometro-relay.XXX.workers.dev" />
          </div>
          <p class="hint-text">
            Deploy gratuito em <strong>Cloudflare Workers</strong> — veja instruções no README.
          </p>
        </div>

        <div class="divider" />

        <div class="group">
          <div class="group-title">2. Código da sala</div>
          <div class="room-row">
            <span class="room-code">{{ obs.roomCode }}</span>
            <button class="icon-btn" title="Gerar novo código" @click="obs.newRoomCode()">🔄</button>
          </div>
          <p class="hint-text">Este código vincula o bridge ao seu browser. Não compartilhe.</p>
        </div>

        <div class="divider" />

        <div class="group">
          <div class="group-title">3. Rode o bridge localmente</div>
          <div class="cmd-block">
            <code>{{ obs.bridgeCmd }}</code>
            <button class="copy-btn" @click="copyCmd">📋</button>
          </div>
          <p class="hint-text">
            Na pasta <strong>obs-bridge/</strong>: instale com
            <code class="inline-code">npm install</code> e rode o comando acima.
          </p>
        </div>

        <div class="divider" />

        <div class="group">
          <div class="group-title">4. Conectar</div>
          <div class="conn-actions">
            <button v-if="obs.status !== 'connected'" class="btn-connect"
                    :disabled="obs.status === 'connecting'" @click="obs.connect()">
              {{ obs.status === 'connecting' ? 'Conectando…' : 'Conectar' }}
            </button>
            <button v-else class="btn-disconnect" @click="obs.disconnect()">Desconectar</button>
            <span class="status-text" :class="obs.status">{{ statusLabel[obs.status] }}</span>
          </div>
          <p v-if="obs.errorMsg" class="error-msg">{{ obs.errorMsg }}</p>
        </div>
      </template>

      <!-- ── DIRECT MODE ── -->
      <template v-else>
        <div class="group">
          <div class="group-title">Conexão OBS</div>
          <div class="conn-fields">
            <div class="field">
              <label class="field-label">Host</label>
              <input v-model="obs.directHost" class="text-input" placeholder="localhost" />
            </div>
            <div class="field field-sm">
              <label class="field-label">Porta</label>
              <input v-model.number="obs.directPort" type="number" class="text-input" placeholder="4455" />
            </div>
          </div>
          <div class="field">
            <label class="field-label">Senha (se configurada)</label>
            <input v-model="obs.directPass" type="password" class="text-input"
                   placeholder="deixe vazio se sem senha" />
          </div>
          <div class="conn-actions">
            <button v-if="obs.status !== 'connected'" class="btn-connect"
                    :disabled="obs.status === 'connecting'" @click="obs.connect()">
              {{ obs.status === 'connecting' ? 'Conectando…' : 'Conectar' }}
            </button>
            <button v-else class="btn-disconnect" @click="obs.disconnect()">Desconectar</button>
            <span class="status-text" :class="obs.status">{{ statusLabel[obs.status] }}</span>
          </div>
          <p v-if="obs.errorMsg" class="error-msg">{{ obs.errorMsg }}</p>
        </div>
      </template>

      <div class="divider" />

      <!-- Trigger -->
      <div class="group">
        <div class="group-title">Gatilho</div>
        <div class="trigger-pills">
          <button class="pill" :class="{ active: obs.trigger === 'record-start' }"
                  @click="obs.trigger = 'record-start'">⏺ Gravação iniciada</button>
          <button class="pill" :class="{ active: obs.trigger === 'stream-start' }"
                  @click="obs.trigger = 'stream-start'">📡 Live iniciada</button>
          <button class="pill" :class="{ active: obs.trigger === 'scene-change' }"
                  @click="obs.trigger = 'scene-change'">🎬 Cena ativada</button>
        </div>
        <div v-if="obs.trigger === 'scene-change'" class="field" style="margin-top:0.5rem">
          <label class="field-label">Nome da cena (ou parte)</label>
          <input v-model="obs.triggerScene" class="text-input" placeholder="ex: Gameplay" />
        </div>
      </div>

      <div class="divider" />

      <!-- Trigger time -->
      <div class="group">
        <div class="group-title">
          Tempo ao disparar
          <span class="time-preview">{{ obs.triggerTimeLabel }}</span>
        </div>
        <div class="spinners">
          <div v-for="[lbl, val, onInput, up, dn] in [
            ['Horas', obs.triggerH, onH, () => adjH(1), () => adjH(-1)],
            ['Min',   obs.triggerM, onM, () => adjM(1), () => adjM(-1)],
            ['Seg',   obs.triggerS, onS, () => adjS(1), () => adjS(-1)],
          ]" :key="lbl as string" class="spinner">
            <button class="spin-btn" @click="(up as ()=>void)()">▲</button>
            <div class="spin-field">
              <input type="number" :value="val as number" class="spin-input"
                     @input="(onInput as (e:Event)=>void)($event)" />
              <span class="spin-label">{{ lbl }}</span>
            </div>
            <button class="spin-btn" @click="(dn as ()=>void)()">▼</button>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<style scoped>
.obs-panel {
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
.section-toggle:hover { background: var(--bg-surface); }

.toggle-left  { display: flex; align-items: center; gap: 0.55rem; }
.toggle-right { display: flex; align-items: center; gap: 0.5rem; }

.status-dot {
  width: 8px; height: 8px;
  border-radius: 50%; flex-shrink: 0;
  transition: background 0.3s;
}
.status-dot.disconnected { background: var(--text-muted); }
.status-dot.connecting   { background: #f59e0b; animation: blink-dot 1s ease-in-out infinite; }
.status-dot.connected    { background: #22c55e; box-shadow: 0 0 6px #22c55e88; }
.status-dot.error        { background: var(--accent); }

.badge {
  font-size: 0.65rem; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.08em;
  border-radius: 999px; padding: 0.1rem 0.5rem;
}
.badge.green  { color: #22c55e; border: 1px solid #22c55e55; }
.badge.yellow { color: #f59e0b; border: 1px solid #f59e0b55; }

.toggle-arrow { font-size: 1.1rem; transition: transform 0.25s ease; color: var(--text-muted); }
.toggle-arrow.open { transform: rotate(180deg); }

.section-body {
  padding: 0 1.2rem 1.2rem;
  display: flex; flex-direction: column; gap: 0.85rem;
  border-top: 1px solid var(--border);
}

/* Mode selector */
.mode-row { display: flex; gap: 0.5rem; padding-top: 0.85rem; }
.mode-btn {
  flex: 1; display: flex; flex-direction: column; align-items: center; gap: 0.2rem;
  padding: 0.6rem 0.5rem;
  background: var(--bg-surface); color: var(--text-muted);
  border: 1px solid var(--border); border-radius: 10px;
  font-size: 0.82rem; font-weight: 600; cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.mode-btn:hover { border-color: var(--accent); color: var(--text); }
.mode-btn.active { border-color: var(--accent); background: var(--accent-dim); color: var(--accent); }
.mode-hint { font-size: 0.65rem; font-weight: 400; color: var(--text-muted); }
.mode-btn.active .mode-hint { color: var(--accent); opacity: 0.7; }

.divider { height: 1px; background: var(--border); }

.group { display: flex; flex-direction: column; gap: 0.5rem; }
.group-title {
  font-size: 0.72rem; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.08em;
  color: var(--text-muted);
  display: flex; align-items: center; gap: 0.6rem;
  padding-top: 0.4rem;
}
.time-preview {
  font-family: 'Courier New', monospace;
  color: var(--accent); font-size: 0.88rem;
  font-weight: 700; text-transform: none;
}

.field { display: flex; flex-direction: column; gap: 0.25rem; }
.field-label { font-size: 0.7rem; color: var(--text-muted); }
.field-sm { max-width: 6rem; }
.conn-fields { display: flex; gap: 0.5rem; }

.text-input {
  background: var(--bg-surface); color: var(--text);
  border: 1px solid var(--border); border-radius: 7px;
  padding: 0.4rem 0.65rem; font-size: 0.85rem; outline: none;
  transition: border-color 0.15s; width: 100%;
}
.text-input:focus { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-dim); }
.text-input::placeholder { color: var(--text-muted); opacity: 0.6; }

/* Room code */
.room-row { display: flex; align-items: center; gap: 0.6rem; }
.room-code {
  font-family: 'Courier New', monospace; font-size: 1.4rem;
  font-weight: 700; letter-spacing: 0.12em; color: var(--accent);
}
.icon-btn {
  background: var(--bg-surface); border: 1px solid var(--border);
  border-radius: 6px; padding: 0.25rem 0.5rem;
  cursor: pointer; font-size: 0.9rem;
  transition: background 0.15s, border-color 0.15s;
}
.icon-btn:hover { border-color: var(--accent); background: var(--accent-dim); }

/* Bridge command */
.cmd-block {
  display: flex; align-items: center; gap: 0.5rem;
  background: var(--bg-surface); border: 1px solid var(--border);
  border-radius: 8px; padding: 0.5rem 0.75rem;
}
.cmd-block code {
  flex: 1; font-family: 'Courier New', monospace;
  font-size: 0.8rem; color: var(--accent);
  word-break: break-all;
}
.copy-btn {
  background: none; border: none;
  cursor: pointer; font-size: 1rem; flex-shrink: 0;
  opacity: 0.7; transition: opacity 0.15s;
}
.copy-btn:hover { opacity: 1; }

.hint-text {
  font-size: 0.72rem; color: var(--text-muted); margin: 0; line-height: 1.5;
}
.hint-text strong { color: var(--text); }
.inline-code {
  font-family: 'Courier New', monospace; font-size: 0.78rem;
  background: var(--bg-surface); padding: 0.1rem 0.35rem;
  border-radius: 4px; color: var(--accent);
}

/* Connection actions */
.conn-actions { display: flex; align-items: center; gap: 0.75rem; }
.btn-connect, .btn-disconnect {
  padding: 0.4rem 1.2rem; border-radius: 7px;
  font-size: 0.82rem; font-weight: 600; cursor: pointer;
  border: 1px solid var(--border);
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}
.btn-connect { background: var(--accent); color: #fff; border-color: var(--accent); }
.btn-connect:hover:not(:disabled) { box-shadow: 0 0 12px var(--accent-glow); }
.btn-connect:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-disconnect { background: transparent; color: var(--text-muted); }
.btn-disconnect:hover { border-color: var(--accent); color: var(--accent); }

.status-text { font-size: 0.75rem; font-weight: 600; }
.status-text.disconnected { color: var(--text-muted); }
.status-text.connecting   { color: #f59e0b; }
.status-text.connected    { color: #22c55e; }
.status-text.error        { color: var(--accent); }

.error-msg {
  font-size: 0.75rem; color: var(--accent); margin: 0;
  padding: 0.4rem 0.6rem; background: var(--accent-dim);
  border-radius: 6px; border: 1px solid var(--accent);
  white-space: pre-line;
}

/* Trigger */
.trigger-pills { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.pill {
  padding: 0.3rem 0.8rem; border-radius: 999px;
  font-size: 0.78rem; font-weight: 500; cursor: pointer;
  border: 1px solid var(--border); background: var(--bg-surface); color: var(--text-muted);
  transition: background 0.15s, color 0.15s, border-color 0.15s; white-space: nowrap;
}
.pill:hover { border-color: var(--accent); color: var(--text); }
.pill.active { background: var(--accent-dim); border-color: var(--accent); color: var(--accent); font-weight: 700; }

/* Spinners */
.spinners { display: flex; gap: 1.2rem; }
.spinner  { display: flex; flex-direction: column; align-items: center; gap: 0.25rem; }
.spin-btn {
  width: 2rem; height: 1.5rem;
  background: var(--bg-surface); color: var(--text-muted);
  border: 1px solid var(--border); border-radius: 5px;
  font-size: 0.65rem; cursor: pointer;
  transition: background 0.12s, color 0.12s;
}
.spin-btn:hover { background: var(--accent-dim); color: var(--accent); border-color: var(--accent); }
.spin-field { display: flex; flex-direction: column; align-items: center; gap: 0.1rem; }
.spin-input {
  width: 3.2rem; text-align: center;
  background: var(--bg-card); color: var(--text);
  border: 1px solid var(--border); border-radius: 7px;
  font-size: 1.4rem; font-family: 'Courier New', monospace;
  font-weight: 700; padding: 0.25rem 0; outline: none;
  -moz-appearance: textfield;
}
.spin-input::-webkit-outer-spin-button,
.spin-input::-webkit-inner-spin-button { -webkit-appearance: none; }
.spin-input:focus { border-color: var(--accent); }
.spin-label { font-size: 0.62rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.08em; }

@keyframes blink-dot {
  0%, 100% { opacity: 1; }
  50%       { opacity: 0.3; }
}
</style>
