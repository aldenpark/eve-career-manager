export const personalFitSchemaVersion = 1
export const maxPersonalFitTextLength = 20000

function validStatus(value) {
  return value === 'parsed' || value === 'partial' || value === 'invalid'
}

/**
 * Builds the small allowlisted record persisted for an owner-entered fit.
 * Parsed rows are reproducible from rawText, so no character or token data is
 * stored with the record.
 */
export function buildPersonalFitRecord({ name, rawText, parseStatus, updatedAt }) {
  const safeName = typeof name === 'string' ? name.trim().slice(0, 80) : ''
  if (!safeName) throw new Error('A personal fit name is required')
  if (typeof rawText !== 'string' || rawText.length === 0 || rawText.length > maxPersonalFitTextLength) throw new Error('Fit text is empty or too large')
  if (!validStatus(parseStatus)) throw new Error('Invalid fit parse status')
  if (typeof updatedAt !== 'string' || updatedAt.length === 0) throw new Error('Fit timestamp is required')
  return {
    schemaVersion: personalFitSchemaVersion,
    name: safeName,
    rawText,
    source: 'user-entered',
    sourceFormat: 'eft',
    parseStatus,
    updatedAt,
  }
}

export function normalizePersonalFitRecord(value) {
  if (!value || value.schemaVersion !== personalFitSchemaVersion || value.source !== 'user-entered' || value.sourceFormat !== 'eft') return null
  try {
    return buildPersonalFitRecord(value)
  } catch (error) {
    return null
  }
}

