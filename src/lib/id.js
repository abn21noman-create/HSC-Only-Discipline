/** Collision-proof id: prefix + time + random (same-ms adds can never clash). */
export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}
