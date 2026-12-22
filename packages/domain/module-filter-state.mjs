export const defaultModuleFilterState = {
  search: '',
  group: 'all',
  tech: 'all',
  meta: 'all',
  cloneGrade: 'all',
}

/**
 * Module links contain only public SDE choices. The character-dependent
 * usability toggle is deliberately excluded from this state contract.
 */
export function parseModuleFilterState(search = '') {
  const params = search instanceof URLSearchParams ? search : new URLSearchParams(search)
  return {
    search: params.get('moduleQ') ?? defaultModuleFilterState.search,
    group: params.get('moduleGroup') ?? defaultModuleFilterState.group,
    tech: params.get('moduleTech') ?? defaultModuleFilterState.tech,
    meta: params.get('moduleMeta') ?? defaultModuleFilterState.meta,
    cloneGrade: params.get('moduleClone') ?? defaultModuleFilterState.cloneGrade,
  }
}

export function serializeModuleFilterState(state) {
  const params = new URLSearchParams()
  if (state.search.trim()) params.set('moduleQ', state.search.trim())
  if (state.group !== defaultModuleFilterState.group) params.set('moduleGroup', state.group)
  if (state.tech !== defaultModuleFilterState.tech) params.set('moduleTech', state.tech)
  if (state.meta !== defaultModuleFilterState.meta) params.set('moduleMeta', state.meta)
  if (state.cloneGrade !== defaultModuleFilterState.cloneGrade) params.set('moduleClone', state.cloneGrade)
  return params
}
