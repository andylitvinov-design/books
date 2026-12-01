import WebSocket from 'ws'
import {GEMINI_LIVE_PRIVATE_WEBSOCKET} from './gemini-live-provider.mjs'

export const GEMINI_LIVE_MAX_FRAME_BYTES = 600000
const connectSocket = (url, options) => new WebSocket(url, options)
const unavailable = 'GEMINI_LIVE_UNAVAILABLE'

// The caller authorizes the project, data and model before opening an upstream.
export function openGeminiLiveUpstream({
  apiKey, signal, connect = connectSocket, handshakeTimeout, maxBufferedBytes = Infinity
}) {
  if (signal?.aborted || typeof apiKey !== 'string' || !apiKey) throw Error(unavailable)
  let socket
  try {
    socket = connect(GEMINI_LIVE_PRIVATE_WEBSOCKET, {
      headers: {'x-goog-api-key': apiKey},
      handshakeTimeout,
      maxPayload: GEMINI_LIVE_MAX_FRAME_BYTES,
      perMessageDeflate: false,
      followRedirects: false
    })
  } catch { throw Error(unavailable) }

  let closed = false
  function send(frame) {
    if (closed || signal?.aborted || (socket.bufferedAmount ?? 0) > maxBufferedBytes) throw Error(unavailable)
    try { socket.send(JSON.stringify(frame)) } catch { throw Error(unavailable) }
  }
  function close() {
    if (closed) return
    closed = true
    try { socket.terminate() } catch {}
  }
  return {socket, send, close}
}
