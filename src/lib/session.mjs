import { hex } from './store.mjs'

const sessions = new Map()
export function startSession() {
  const token = hex()
  sessions.set(token, { expires: Date.now() + 8 * 3600000, demo: hex() })
  return token
}
export function activeSession(token) {
  const now = Date.now()
  for (const [id, session] of sessions) if (session.expires <= now) sessions.delete(id)
  return sessions.get(token)
}
export function endSession(token) {
  sessions.delete(token)
}
export function endAllSessions() {
  sessions.clear()
}
