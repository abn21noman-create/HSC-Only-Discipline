// Shared validators for user-generated question bank data.
// Corrupted or hand-edited localStorage entries must never crash the UI
// or the live exam room.

export function isValidMcq(q) {
  return Boolean(
    q &&
      typeof q.q === 'string' &&
      Array.isArray(q.options) &&
      q.options.length >= 2 &&
      q.options.every((o) => typeof o === 'string') &&
      Number.isInteger(q.answer) &&
      q.answer >= 0 &&
      q.answer < q.options.length
  )
}

export function isValidCq(c) {
  return Boolean(c && typeof c.stem === 'string' && c.parts && typeof c.parts === 'object')
}

export function sanitizeMcqList(list) {
  return Array.isArray(list) ? list.filter(isValidMcq) : []
}

export function sanitizeCqList(list) {
  return Array.isArray(list) ? list.filter(isValidCq) : []
}
