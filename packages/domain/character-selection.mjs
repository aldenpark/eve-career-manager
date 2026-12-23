import { dateValueMillis } from './date-value.mjs'

/**
 * Choose the character shown after an owner-index refresh.
 *
 * Keeping this decision pure prevents a slower Firestore read or a revoked
 * character from leaving the UI pointed at a character that no longer exists.
 * A current valid selection wins; otherwise the optional preferred character
 * wins, followed by the most recently active indexed character.
 */
export function selectCharacterId(characters, currentId = '', preferredId = '') {
  const entries = Array.isArray(characters)
    ? characters.filter((character) => character && typeof character.id === 'string' && character.id.length > 0)
    : []
  const ids = new Set(entries.map((character) => character.id))
  if (ids.has(String(currentId))) return String(currentId)
  if (ids.has(String(preferredId))) return String(preferredId)

  return [...entries]
    .sort((left, right) => characterActivityMillis(right) - characterActivityMillis(left) || left.id.localeCompare(right.id))
    .at(0)?.id ?? ''
}

export function characterActivityMillis(character) {
  const attempt = dateValueMillis(character?.lastSyncAttemptAt)
  if (Number.isFinite(attempt)) return attempt
  const synced = dateValueMillis(character?.syncedAt)
  return Number.isFinite(synced) ? synced : 0
}
