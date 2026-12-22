export const defaultShipFilterState = {
  search: '',
  career: 'all',
  group: 'all',
  treeGroup: 'all',
  tech: 'all',
  faction: 'all',
  communityRole: 'all',
  cloneGrade: 'all',
  characteristics: [],
  characteristicMode: 'and',
  onlyFly: false,
}

/**
 * URL state is intentionally limited to public browser choices. Character
 * selection and snapshot data stay in Firebase/Auth state, never in a link.
 */
export function parseShipFilterState(search = '') {
  const params = search instanceof URLSearchParams ? search : new URLSearchParams(search)
  const characteristics = (params.get('characteristics') ?? '').split(',').map((entry) => entry.trim()).filter(Boolean)
  return {
    search: params.get('q') ?? defaultShipFilterState.search,
    career: params.get('career') ?? defaultShipFilterState.career,
    group: params.get('group') ?? defaultShipFilterState.group,
    treeGroup: params.get('tree') ?? defaultShipFilterState.treeGroup,
    tech: params.get('tech') ?? defaultShipFilterState.tech,
    faction: params.get('faction') ?? defaultShipFilterState.faction,
    communityRole: params.get('role') ?? defaultShipFilterState.communityRole,
    cloneGrade: params.get('clone') ?? defaultShipFilterState.cloneGrade,
    characteristics: [...new Set(characteristics)],
    characteristicMode: characteristics.length > 0 && params.get('mode') === 'or' ? 'or' : defaultShipFilterState.characteristicMode,
    onlyFly: params.get('onlyFly') === 'true',
  }
}

export function serializeShipFilterState(state) {
  const params = new URLSearchParams()
  if (state.search.trim()) params.set('q', state.search.trim())
  if (state.career !== defaultShipFilterState.career) params.set('career', state.career)
  if (state.group !== defaultShipFilterState.group) params.set('group', state.group)
  if (state.treeGroup !== defaultShipFilterState.treeGroup) params.set('tree', state.treeGroup)
  if (state.tech !== defaultShipFilterState.tech) params.set('tech', state.tech)
  if (state.faction !== defaultShipFilterState.faction) params.set('faction', state.faction)
  if (state.communityRole !== defaultShipFilterState.communityRole) params.set('role', state.communityRole)
  if (state.cloneGrade !== defaultShipFilterState.cloneGrade) params.set('clone', state.cloneGrade)
  const characteristics = [...new Set(state.characteristics)].filter(Boolean)
  if (characteristics.length > 0) params.set('characteristics', characteristics.join(','))
  if (characteristics.length > 0 && state.characteristicMode === 'or') params.set('mode', 'or')
  if (state.onlyFly) params.set('onlyFly', 'true')
  return params
}
