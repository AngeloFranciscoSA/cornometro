/**
 * Cornômetro Relay — Cloudflare Worker
 *
 * Each room connects exactly two clients:
 *   - "bridge" : the local obs-bridge.js script
 *   - "browser": the Cornômetro tab in the user's browser
 *
 * The bridge forwards OBS events to the browser.
 */

export interface Env {
  ROOMS: DurableObjectNamespace
}

// ── Durable Object: one instance per room code ────────────
export class Room implements DurableObject {
  constructor(
    private readonly state: DurableObjectState,
    private readonly env: Env,
  ) {}

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket upgrade', { status: 426 })
    }

    const url = new URL(request.url)
    const role = url.searchParams.get('role') === 'bridge' ? 'bridge' : 'browser'

    const pair = new WebSocketPair()
    this.state.acceptWebSocket(pair[1], [role])

    // Notify existing browser clients that bridge connected/disconnected
    if (role === 'bridge') {
      this.broadcast('browser', JSON.stringify({ type: 'bridge-connected' }))
    }

    return new Response(null, { status: 101, webSocket: pair[0] })
  }

  webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): void {
    const [role] = this.state.getTags(ws)

    // Only bridge → browser direction
    if (role === 'bridge') {
      this.broadcast('browser', message)
    }
  }

  webSocketClose(ws: WebSocket): void {
    const [role] = this.state.getTags(ws)
    if (role === 'bridge') {
      this.broadcast('browser', JSON.stringify({ type: 'bridge-disconnected' }))
    }
  }

  webSocketError(ws: WebSocket): void {
    this.webSocketClose(ws)
  }

  private broadcast(targetRole: string, message: string | ArrayBuffer): void {
    for (const client of this.state.getWebSockets(targetRole)) {
      try {
        client.send(message)
      } catch {
        // client already closed
      }
    }
  }
}

// ── Worker entry ──────────────────────────────────────────
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
    }

    if (request.method === 'OPTIONS') return new Response(null, { headers: cors })

    if (url.pathname === '/') {
      return new Response('Cornômetro Relay v1 — ok', { headers: cors })
    }

    // Room path: /<room-code>
    const roomCode = url.pathname.slice(1).toLowerCase().trim()
    if (!roomCode || roomCode.length < 4) {
      return new Response('Código de sala inválido (mínimo 4 caracteres)', { status: 400 })
    }

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket', { status: 426, headers: cors })
    }

    const id = env.ROOMS.idFromName(roomCode)
    const room = env.ROOMS.get(id)
    return room.fetch(request)
  },
}
