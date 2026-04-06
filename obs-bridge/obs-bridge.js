#!/usr/bin/env node
/**
 * Cornômetro OBS Bridge
 * Conecta o OBS WebSocket ao relay e encaminha eventos para o browser.
 *
 * Uso:
 *   node obs-bridge.js <codigo-da-sala> [senha-obs] [host-obs] [porta-obs]
 *
 * Exemplos:
 *   node obs-bridge.js abc12345
 *   node obs-bridge.js abc12345 minha-senha
 *   node obs-bridge.js abc12345 minha-senha 192.168.1.10 4455
 */

const crypto = require('crypto')
const { WebSocket } = require('ws')

// ── Args ──────────────────────────────────────────────────
const [,, roomCode, obsPassword = '', obsHost = 'localhost', obsPort = '4455'] = process.argv

if (!roomCode) {
  console.error('❌  Código de sala obrigatório.')
  console.error('    Uso: node obs-bridge.js <codigo-da-sala> [senha-obs]')
  process.exit(1)
}

// Relay URL — troque pelo seu worker depois do deploy
const RELAY_URL = process.env.RELAY_URL || 'wss://cornometro-relay.SEU_SUBDOMINIO.workers.dev'

const OBS_URL   = `ws://${obsHost}:${obsPort}`
const ROOM_URL  = `${RELAY_URL}/${roomCode}?role=bridge`

console.log(`💀  Cornômetro OBS Bridge`)
console.log(`    Sala    : ${roomCode}`)
console.log(`    OBS     : ${OBS_URL}`)
console.log(`    Relay   : ${RELAY_URL}\n`)

// ── Relay connection ──────────────────────────────────────
let relay = null
let relayReady = false

function connectRelay() {
  console.log('🔌  Conectando ao relay…')
  relay = new WebSocket(ROOM_URL)

  relay.on('open', () => {
    relayReady = true
    console.log('✅  Relay conectado. Aguardando OBS…')
    connectObs()
  })

  relay.on('close', () => {
    relayReady = false
    console.log('⚠️   Relay desconectado. Reconectando em 5s…')
    setTimeout(connectRelay, 5000)
  })

  relay.on('error', (err) => {
    console.error('❌  Relay erro:', err.message)
  })
}

// ── OBS WebSocket ─────────────────────────────────────────
let obs = null

function connectObs() {
  console.log('🎬  Conectando ao OBS…')
  obs = new WebSocket(OBS_URL)

  obs.on('message', async (data) => {
    let msg
    try { msg = JSON.parse(data.toString()) } catch { return }

    // Hello → Identify
    if (msg.op === 0) {
      const d = { rpcVersion: 1, eventSubscriptions: 2047 }
      if (msg.d?.authentication) {
        d.authentication = computeAuth(
          obsPassword,
          msg.d.authentication.salt,
          msg.d.authentication.challenge,
        )
      }
      obs.send(JSON.stringify({ op: 1, d }))
    }

    // Identified → connected
    if (msg.op === 2) {
      console.log('✅  OBS conectado! Bridge ativa.\n')
    }

    // Event → forward to relay
    if (msg.op === 5 && relayReady) {
      const payload = JSON.stringify({
        type: 'obs-event',
        eventType: msg.d.eventType,
        eventData: msg.d.eventData ?? {},
      })
      relay.send(payload)
    }
  })

  obs.on('close', () => {
    console.log('⚠️   OBS desconectado. Reconectando em 3s…')
    setTimeout(connectObs, 3000)
  })

  obs.on('error', (err) => {
    console.error('❌  OBS erro:', err.message)
    console.error('    Verifique se o OBS está aberto e o WebSocket Server ativo.')
  })
}

// ── Auth hash (obs-websocket v5) ──────────────────────────
function computeAuth(password, salt, challenge) {
  const secret = crypto.createHash('sha256').update(password + salt).digest('base64')
  return crypto.createHash('sha256').update(secret + challenge).digest('base64')
}

// ── Start ─────────────────────────────────────────────────
connectRelay()

process.on('SIGINT', () => {
  console.log('\n👋  Encerrando bridge…')
  obs?.close()
  relay?.close()
  process.exit(0)
})
