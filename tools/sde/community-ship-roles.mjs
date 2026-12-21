export const COMMUNITY_ROLE_SOURCE = {
  id: 'eve-university-ship-type-quick-reference',
  title: 'EVE University Wiki — Ship type quick reference',
  url: 'https://wiki.eveuniversity.org/Ship_type_quick_reference',
  license: 'CC BY-SA 4.0',
  caveat: 'The source page warns that the list is partly incomplete, may contain outdated notes, and contains known errors.',
}

const roleRules = [
  { role: 'Exploration', matches: (entry) => /scan|probe/i.test(`${entry.class} ${entry.notes}`) },
  { role: 'Mining', matches: (entry) => /mining|gas yield|ore/i.test(`${entry.class} ${entry.notes}`) },
  { role: 'Salvaging', matches: (entry) => /salvag/i.test(entry.notes) },
  { role: 'Hauling', matches: (entry) => /hauler|freighter|transport/i.test(entry.class) },
  { role: 'Logistics', matches: (entry) => /logi|remote (?:armor|shield)|shield xfer|armor rep|energy xfer|remote repair/i.test(`${entry.class} ${entry.notes}`) },
  { role: 'Industrial command', matches: (entry) => /industrial command/i.test(entry.notes) },
  { role: 'Fleet command', matches: (entry) => /command/i.test(entry.notes) },
  { role: 'Covert operations', matches: (entry) => /covops|covert/i.test(`${entry.class} ${entry.notes}`) },
  { role: 'Interdiction', matches: (entry) => /interdict|bubble/i.test(`${entry.class} ${entry.notes}`) },
  { role: 'Electronic warfare', matches: (entry) => /ecm|sensor damp|weapon disrupt|target paint|tracking disrupt|ewar/i.test(`${entry.class} ${entry.notes}`) },
]

const nameAliases = new Map([
  ['Magnate Gold', 'Gold Magnate'],
  ['Magnate Silver', 'Silver Magnate'],
  ['Magnate Sarum', 'Sarum Magnate'],
  ['Imicus Navy Issue', 'Navy Issue Imicus'],
  ['Maulus Navy Issue', 'Navy Issue Maulus'],
  ['Probe Fleet Issue', 'Fleet Issue Probe'],
  ['Rifter Fleet Issue', 'Fleet Issue Rifter'],
  ['Hurricane Fleet Issue', 'Fleet Issue Hurricane'],
  ['Stabber Fleet Issue', 'Fleet Issue Stabber'],
  ['Tempest Fleet Issue', 'Fleet Issue Tempest'],
  ['Drake Navy Issue', 'Navy Issue Drake'],
  ['Caracal Navy Issue', 'Navy Issue Caracal'],
  ['Raven Navy Issue', 'Navy Issue Raven'],
  ['Scythe Fleet Issue', 'Fleet Issue Scythe'],
  ['Typhoon Fleet Issue', 'Fleet Issue Typhoon'],
  ['Megathron Navy Issue', 'Navy Issue Megathron'],
  ['Dominix Navy Issue', 'Navy Issue Dominix'],
  ['Apocalypse Navy Issue', 'Navy Issue Apocalypse'],
  ['Omen Navy Issue', 'Navy Issue Omen'],
  ['Augoror Navy Issue', 'Navy Issue Augoror'],
  ['Moa Navy Issue', 'Navy Issue Moa'],
  ['Vexor Navy Issue', 'Navy Issue Vexor'],
  ['Catalyst Navy Issue', 'Navy Issue Catalyst'],
])

function cleanWikitext(value) {
  return value
    .replace(/\[\[File:[^\]]+\]\]/g, '')
    .replace(/\{\{tooltip\|[^|}]*\|([^}]+)\}\}/g, '$1')
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/'''/g, '')
    .replace(/''/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function shipName(cell) {
  const links = [...cell.matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)]
  const link = links.find((entry) => !entry[1].startsWith('File:') && !entry[1].startsWith('Category:'))
  return cleanWikitext(link?.[2] ?? link?.[1] ?? cell)
}

function parseRows(rawWikitext) {
  const tableStart = rawWikitext.indexOf('{| class="wikitable sortable"')
  const tableEnd = rawWikitext.indexOf('\n|}', tableStart)
  if (tableStart < 0 || tableEnd < 0) throw new Error('Community ship quick-reference table was not found')

  const table = rawWikitext.slice(tableStart, tableEnd)
  return table.split(/\n\|-/).slice(1).flatMap((row) => {
    const cells = row.replaceAll('||', '\n|').split(/\n\|/).slice(1).map((cell) => cell.trim())
    if (cells.length < 7) return []
    const name = shipName(cells[0])
    if (!name || name === 'Ship') return []
    return [{ name, class: cleanWikitext(cells[2]), notes: cleanWikitext(cells[6]) }]
  })
}

export function buildCommunityRoleSnapshot(rawWikitext, catalogShips, retrievedAt) {
  const shipsByName = new Map(catalogShips.map((ship) => [ship.name, ship]))
  const matched = new Map()
  const unmatchedShipNames = []

  for (const row of parseRows(rawWikitext)) {
    const catalogName = nameAliases.get(row.name) ?? row.name
    const ship = shipsByName.get(catalogName)
    if (!ship) {
      unmatchedShipNames.push(row.name)
      continue
    }

    const roles = roleRules.filter((rule) => rule.matches(row)).map((rule) => rule.role)
    if (roles.length === 0) continue
    matched.set(ship.typeId, {
      typeId: ship.typeId,
      name: ship.name,
      roles,
      evidence: roles.map((role) => ({
        role,
        sourceId: COMMUNITY_ROLE_SOURCE.id,
        text: [row.class && `Class: ${row.class}`, row.notes && `Notes: ${row.notes}`].filter(Boolean).join(' · '),
      })),
    })
  }

  return {
    status: 'community-evidence-snapshot',
    retrievedAt,
    source: COMMUNITY_ROLE_SOURCE,
    coverage: 'Community role evidence is derived from explicit class and notes text in the pinned source page. It is not an official EVE career or SDE field.',
    unmatchedShipNames: [...new Set(unmatchedShipNames)].sort((left, right) => left.localeCompare(right)),
    ships: [...matched.values()].sort((left, right) => left.name.localeCompare(right.name) || left.typeId - right.typeId),
  }
}
