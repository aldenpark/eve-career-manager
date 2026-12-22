export const defaultShipTreeState = { factionId: '' }

/**
 * Ship Tree links identify only a public SDE faction layout. Invalid IDs are
 * discarded so a link cannot manufacture a faction outside the imported data.
 */
export function parseShipTreeState(search = '') {
  const params = search instanceof URLSearchParams ? search : new URLSearchParams(search)
  const factionId = params.get('treeFaction') ?? ''
  return { factionId: /^\d+$/.test(factionId) && Number(factionId) > 0 ? factionId : defaultShipTreeState.factionId }
}

export function serializeShipTreeState(state) {
  const params = new URLSearchParams()
  if (state.factionId) params.set('treeFaction', state.factionId)
  return params
}
