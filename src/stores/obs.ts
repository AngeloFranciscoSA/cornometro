import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useTimerStore } from './timer'

export type ObsStatus  = 'disconnected' | 'connecting' | 'connected' | 'error'
export type ObsTrigger = 'record-start' | 'stream-start' | 'scene-change'
export type ObsMode    = 'relay' | 'direct'

const OP = { Hello: 0, Identify: 1, Identified: 2, Event: 5 } as const

export const useObsStore = defineStore('obs', () => {
  const timer = useTimerStore()

  // ── Mode ────────────────────────────────────────────────
  const mode = ref<ObsMode>('relay')

  // ── Relay settings ──────────────────────────────────────
  const relayUrl   = ref('wss://cornometro-relay.SEU_SUBDOMINIO.workers.dev')
  const roomCode   = ref(generateCode())

  // ── Direct settings ─────────────────────────────────────
  const directHost = ref('localhost')
  const directPort = ref(4455)
  const directPass = ref('')

  // ── Shared status ───────────────────────────────────────
  const status   = ref<ObsStatus>('disconnected')
  const errorMsg = ref('')
  const bridgeConnected = ref(false) // relay mode only

  // ── Trigger config ──────────────────────────────────────
  const trigger      = ref<ObsTrigger>('record-start')
  const triggerScene = ref('')
  const triggerH     = ref(0)
  const triggerM     = ref(25)
  const triggerS     = ref(0)

  // ── WebSocket ref ────────────────────────────────────────
  let ws: WebSocket | null = null

  // ── Computed ─────────────────────────────────────────────
  const bridgeCmd = computed(() => {
    const pass = directPass.value ? ` ${directPass.value}` : ''
    return `node obs-bridge.js ${roomCode.value}${pass}`
  })

  // ── Connect ──────────────────────────────────────────────
  function connect() {
    if (ws) disconnect()
    status.value   = 'connecting'
    errorMsg.value = ''
    bridgeConnected.value = false

    if (mode.value === 'relay') {
      connectRelay()
    } else {
      connectDirect()
    }
  }

  function disconnect() {
    ws?.close()
    ws = null
    status.value = 'disconnected'
    errorMsg.value = ''
    bridgeConnected.value = false
  }

  // ── Relay mode ───────────────────────────────────────────
  function connectRelay() {
    const url = `${relayUrl.value}/${roomCode.value.toLowerCase()}?role=browser`
    ws = new WebSocket(url)

    ws.onopen = () => {
      status.value = 'connected'
    }

    ws.onmessage = (e) => {
      let msg: { type: string; eventType?: string; eventData?: Record<string, unknown> }
      try { msg = JSON.parse(e.data as string) } catch { return }

      if (msg.type === 'bridge-connected')    { bridgeConnected.value = true;  return }
      if (msg.type === 'bridge-disconnected') { bridgeConnected.value = false; return }
      if (msg.type === 'obs-event' && msg.eventType) {
        handleEvent(msg.eventType, msg.eventData ?? {})
      }
    }

    ws.onerror = () => {
      status.value  = 'error'
      errorMsg.value = `Não foi possível conectar ao relay.\nVerifique a URL e se o Worker está deployado.`
    }

    ws.onclose = () => {
      if (status.value !== 'error') status.value = 'disconnected'
      bridgeConnected.value = false
      ws = null
    }
  }

  // ── Direct mode (ws://localhost) ─────────────────────────
  function connectDirect() {
    ws = new WebSocket(`ws://${directHost.value}:${directPort.value}`)

    ws.onmessage = async (e) => {
      let msg: { op: number; d: Record<string, unknown> }
      try { msg = JSON.parse(e.data as string) } catch { return }

      if (msg.op === OP.Hello) {
        const d: Record<string, unknown> = { rpcVersion: 1, eventSubscriptions: 2047 }
        const auth = (msg.d as { authentication?: { salt: string; challenge: string } }).authentication
        if (auth) d.authentication = await computeAuth(directPass.value, auth.salt, auth.challenge)
        ws?.send(JSON.stringify({ op: OP.Identify, d }))
        return
      }

      if (msg.op === OP.Identified) { status.value = 'connected'; return }

      if (msg.op === OP.Event) {
        const d = msg.d as { eventType: string; eventData?: Record<string, unknown> }
        handleEvent(d.eventType, d.eventData ?? {})
      }
    }

    ws.onerror = () => {
      status.value   = 'error'
      errorMsg.value = `Não foi possível conectar em ws://${directHost.value}:${directPort.value}`
    }

    ws.onclose = () => {
      if (status.value !== 'error') status.value = 'disconnected'
      ws = null
    }
  }

  // ── Event handling ───────────────────────────────────────
  function handleEvent(eventType: string, eventData: Record<string, unknown>) {
    const fired =
      (trigger.value === 'record-start' &&
        eventType === 'RecordStateChanged' &&
        eventData.outputState === 'OBS_WEBSOCKET_OUTPUT_STARTED') ||

      (trigger.value === 'stream-start' &&
        eventType === 'StreamStateChanged' &&
        eventData.outputState === 'OBS_WEBSOCKET_OUTPUT_STARTED') ||

      (trigger.value === 'scene-change' &&
        eventType === 'CurrentProgramSceneChanged' &&
        triggerScene.value &&
        String(eventData.sceneName ?? '')
          .toLowerCase()
          .includes(triggerScene.value.toLowerCase()))

    if (fired) fireTimer()
  }

  function fireTimer() {
    timer.setTime(triggerH.value, triggerM.value, triggerS.value)
    setTimeout(() => timer.start(), 50)
  }

  // ── Helpers ──────────────────────────────────────────────
  function generateCode() {
    return Math.random().toString(36).slice(2, 10)
  }

  function newRoomCode() {
    roomCode.value = generateCode()
    if (status.value !== 'disconnected') disconnect()
  }

  async function computeAuth(password: string, salt: string, challenge: string): Promise<string> {
    const enc = new TextEncoder()
    const secretBuf = await crypto.subtle.digest('SHA-256', enc.encode(password + salt))
    const secret    = btoa(String.fromCharCode(...new Uint8Array(secretBuf)))
    const authBuf   = await crypto.subtle.digest('SHA-256', enc.encode(secret + challenge))
    return btoa(String.fromCharCode(...new Uint8Array(authBuf)))
  }

  const pad = (n: number) => String(n).padStart(2, '0')
  const triggerTimeLabel = computed(
    () => `${pad(triggerH.value)}:${pad(triggerM.value)}:${pad(triggerS.value)}`
  )

  return {
    mode, relayUrl, roomCode, directHost, directPort, directPass,
    status, errorMsg, bridgeConnected,
    trigger, triggerScene, triggerH, triggerM, triggerS,
    triggerTimeLabel, bridgeCmd,
    connect, disconnect, newRoomCode,
  }
})
