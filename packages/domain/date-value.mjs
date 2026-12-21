export function dateValueMillis(value) {
  if (!value) return NaN
  if (typeof value === 'string') return Date.parse(value)
  if (typeof value.toDate === 'function') return value.toDate().getTime()
  return NaN
}
