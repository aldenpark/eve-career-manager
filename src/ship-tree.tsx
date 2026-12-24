import { useEffect, useMemo, useState } from 'react'
import { evaluateShipEligibility, type CharacterSkillLevel, type ShipPrerequisite } from './ship-eligibility'
import { parseShipTreeState, serializeShipTreeState } from '../packages/domain/ship-tree-state.mjs'
import { allShipTraits, getShipFilterOptions, shipMatchesFilters, type ShipRecord } from '../packages/domain/ship-catalog'
import shipCatalog from '../data/generated/ship-catalog.json'

type ShipTreeElement = { position: number; elementId: number; name: string }
type ShipTreeFaction = { factionId: number; name: string; description: string; icon?: string; elements: ShipTreeElement[] }
type ShipTreeGroup = { id: number; name: string; description: string; elements: ShipTreeElement[] }
type TreeShip = ShipRecord & { typeId: number; prerequisites: ShipPrerequisite[] }
type TreeSnapshot = { skills?: CharacterSkillLevel[]; skillsStatus?: string }
type TreeLane = { group: ShipTreeGroup | undefined; groupId: number | null; ships: TreeShip[] }

const ships = shipCatalog.ships as TreeShip[]
const shipTreeFactions = shipCatalog.shipTreeFactions as ShipTreeFaction[]
const shipTreeGroups = shipCatalog.shipTreeGroups as ShipTreeGroup[]
const treeGroupsById = new Map(shipTreeGroups.map((group) => [group.id, group]))
const bandOrder = ['Small', 'Medium', 'Large', 'X-Large', 'Unclassified']
const bandLabels: Record<string, string> = { Small: 'Small hulls', Medium: 'Medium hulls', Large: 'Large hulls', 'X-Large': 'X-Large hulls', Unclassified: 'Unclassified' }
const groupOrder = ['Frigate', 'Destroyer', 'Cruiser', 'Battlecruiser', 'Battleship', 'Capital', 'Carrier', 'Dreadnought', 'Titan']
const treeLaneWidth = 250
const treeLaneGap = 70

function formatTechLevel(level: number | null): string {
  return level === 1 ? 'I' : level === 2 ? 'II' : level === 3 ? 'III' : '?'
}

function factionGlyph(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || '??'
}

function treeBand(group: ShipTreeGroup | undefined): string {
  return bandOrder.find((band) => group?.elements.some((element) => element.name === band)) ?? 'Unclassified'
}

function groupSortKey(group: ShipTreeGroup | undefined): number {
  const name = group?.name ?? 'Unassigned'
  const index = groupOrder.findIndex((entry) => name.toLowerCase().includes(entry.toLowerCase()))
  return index < 0 ? groupOrder.length : index
}

function eligibilityLabel(status: string): string {
  return status === 'eligible' ? 'Can fly' : status === 'ineligible' ? 'Missing skills' : 'Unknown'
}

function ShipNode({ ship, snapshot, selected, onSelect }: { ship: TreeShip; snapshot: TreeSnapshot | null; selected: boolean; onSelect: () => void }) {
  const eligibility = evaluateShipEligibility(ship.prerequisites, snapshot?.skills, snapshot?.skillsStatus === 'available')
  const traits = allShipTraits(ship).slice(0, 2).map((trait) => trait.text)
  const techClass = ship.techLevel == null ? 'unknown' : 'tech-' + ship.techLevel
  return <button className={'eve-tree-node ' + (selected ? 'selected' : '')} type="button" aria-pressed={selected} onClick={onSelect} title={ship.name + ' · ' + (ship.shipTreeGroup ?? ship.group)}>
    <span className={'eve-tree-node-tech ' + techClass}>T{formatTechLevel(ship.techLevel)}</span>
    <span className="eve-tree-node-icon" aria-hidden="true">{ship.name.slice(0, 2).toUpperCase()}</span>
    <strong>{ship.name}</strong>
    <small>{ship.group}</small>
    <em className={eligibility.status}>{eligibilityLabel(eligibility.status)}</em>
    {traits.length > 0 && <span className="eve-tree-node-traits">{traits.join(' · ')}</span>}
  </button>
}

export function ShipTree({ snapshot, onOpenShip }: { snapshot: TreeSnapshot | null; onOpenShip: (shipId: number) => void }) {
  const [initialTreeState] = useState(() => parseShipTreeState(window.location.search))
  const [factionId, setFactionId] = useState(() => {
    const requestedFactionId = Number(initialTreeState.factionId)
    return shipTreeFactions.some((entry) => entry.factionId === requestedFactionId) ? requestedFactionId : (shipTreeFactions[0]?.factionId ?? 0)
  })
  const [search, setSearch] = useState('')
  const [treeGrouping, setTreeGrouping] = useState('all')
  const [hullType, setHullType] = useState('all')
  const [hullBand, setHullBand] = useState('all')
  const [tech, setTech] = useState('all')
  const [selectedShipId, setSelectedShipId] = useState<number | null>(null)

  useEffect(() => {
    // Only the public SDE faction choice is shareable. Character eligibility
    // stays in the private snapshot and never enters the URL.
    const url = new URL(window.location.href)
    url.searchParams.delete('treeFaction')
    for (const [key, value] of serializeShipTreeState({ factionId: factionId > 0 ? String(factionId) : '' })) url.searchParams.set(key, value)
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
  }, [factionId])

  const faction = shipTreeFactions.find((entry) => entry.factionId === factionId) ?? shipTreeFactions[0]
  const allFactionShips = useMemo(() => ships.filter((ship) => ship.factionId === faction?.factionId), [faction?.factionId])
  const filterOptions = useMemo(() => getShipFilterOptions(allFactionShips), [allFactionShips])
  // The size band is a visual grouping derived from SDE Ship Tree elements;
  // it is intentionally labelled as derived rather than an official field.
  const bandOptions = useMemo(() => bandOrder.filter((band) => allFactionShips.some((ship) => treeBand(ship.shipTreeGroupId == null ? undefined : treeGroupsById.get(ship.shipTreeGroupId)) === band)), [allFactionShips])
  const techOptions = useMemo(() => [...new Set(allFactionShips.map((ship) => ship.techLevel).filter((level): level is number => level != null))].sort((left, right) => left - right), [allFactionShips])
  const factionShips = useMemo(() => {
    return allFactionShips.filter((ship) => shipMatchesFilters(ship, { search, treeGroup: treeGrouping, group: hullType, tech }) && (hullBand === 'all' || treeBand(ship.shipTreeGroupId == null ? undefined : treeGroupsById.get(ship.shipTreeGroupId)) === hullBand))
  }, [allFactionShips, hullBand, hullType, search, tech, treeGrouping])
  const hasFilters = Boolean(search.trim() || treeGrouping !== 'all' || hullType !== 'all' || hullBand !== 'all' || tech !== 'all')
  const resetFilters = () => { setSearch(''); setTreeGrouping('all'); setHullType('all'); setHullBand('all'); setTech('all'); setSelectedShipId(null) }
  // Changing faction changes the available SDE option IDs, so stale filters
  // must not carry over and make the next faction appear empty.
  const selectFaction = (nextFactionId: number) => { setFactionId(nextFactionId); resetFilters() }
  const treeLanes = useMemo<TreeLane[]>(() => {
    const groupedShips = new Map<number | null, TreeShip[]>()
    factionShips.forEach((ship) => groupedShips.set(ship.shipTreeGroupId, [...(groupedShips.get(ship.shipTreeGroupId) ?? []), ship]))
    return [...groupedShips.entries()]
      .map(([groupId, groupShips]) => ({ group: groupId == null ? undefined : treeGroupsById.get(groupId), groupId, ships: [...groupShips].sort((left, right) => (left.techLevel ?? 99) - (right.techLevel ?? 99) || left.name.localeCompare(right.name)) }))
      .sort((left, right) => groupSortKey(left.group) - groupSortKey(right.group) || (left.group?.name ?? 'Unassigned').localeCompare(right.group?.name ?? 'Unassigned'))
  }, [factionShips])
  const treeMapWidth = Math.max(treeLaneWidth, treeLanes.length * treeLaneWidth + Math.max(0, treeLanes.length - 1) * treeLaneGap)
  const selectedShip = factionShips.find((ship) => ship.typeId === selectedShipId)

  if (!faction) return <section className="panel ship-tree" aria-label="Ship Tree"><p className="empty-state">No public Ship Tree faction data is available.</p></section>

  return <section className="panel ship-tree eve-ship-tree" aria-label="Ship Tree">
    <div className="section-heading"><div><p className="eyebrow">SDE-BACKED VISUAL SHIP TREE</p><h2>Ship Tree</h2></div><span className="source-pill">{shipTreeFactions.length} factions · {factionShips.length}{hasFilters ? ` of ${allFactionShips.length}` : ''} hulls</span></div>
    <div className="eve-tree-shell">
      <aside className="eve-tree-faction-rail" aria-label="Ship Tree factions">
        <span className="eve-tree-rail-label">Factions</span>
        <div className="eve-tree-faction-list">{shipTreeFactions.map((entry) => <button className={'eve-tree-faction ' + (entry.factionId === faction.factionId ? 'selected' : '')} type="button" key={entry.factionId} aria-label={entry.name + ' Ship Tree'} aria-pressed={entry.factionId === faction.factionId} title={entry.name} onClick={() => selectFaction(entry.factionId)}><span>{factionGlyph(entry.name)}</span><small>{entry.name}</small></button>)}</div>
      </aside>
      <div className="eve-tree-main">
        <header className="eve-tree-header"><div><p className="eyebrow">SELECTED FACTION</p><h3>{faction.name}</h3><p>{faction.description || 'No SDE faction description is available.'}</p></div><div className="eve-tree-controls"><label>Find a hull or class<input type="search" value={search} placeholder="Search ships…" onChange={(event) => { setSearch(event.target.value); setSelectedShipId(null) }} /></label><label>Faction (SDE)<select value={String(faction.factionId)} onChange={(event) => selectFaction(Number(event.target.value))}>{shipTreeFactions.map((entry) => <option value={entry.factionId} key={entry.factionId}>{entry.name}</option>)}</select></label></div></header>
        <div className="eve-tree-filters"><label>Hull type (SDE inventory group)<select value={hullType} onChange={(event) => { setHullType(event.target.value); setSelectedShipId(null) }}><option value="all">All hull types</option>{filterOptions.groups.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label><label>Ship Tree grouping (SDE)<select value={treeGrouping} onChange={(event) => { setTreeGrouping(event.target.value); setSelectedShipId(null) }}><option value="all">All Ship Tree groupings</option>{filterOptions.treeGroups.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label><label>Hull size band (SDE-derived)<select value={hullBand} onChange={(event) => { setHullBand(event.target.value); setSelectedShipId(null) }}><option value="all">All hull size bands</option>{bandOptions.map((band) => <option value={band} key={band}>{bandLabels[band]}</option>)}</select></label><label>Technology (SDE)<select value={tech} onChange={(event) => { setTech(event.target.value); setSelectedShipId(null) }}><option value="all">All technology levels</option>{techOptions.map((level) => <option value={level} key={level}>Tech {formatTechLevel(level)}</option>)}</select></label></div>
        <div className="eve-tree-filter-actions"><span>{factionShips.length} matching hull{factionShips.length === 1 ? '' : 's'} in {faction.name}</span>{hasFilters && <button className="text-button" type="button" onClick={resetFilters}>Reset Ship Tree filters</button>}</div>
        <div className="eve-tree-characteristics"><span>Faction characteristics</span>{[...(faction.elements ?? [])].sort((left, right) => left.position - right.position).map((element) => <span className="filter-chip" key={element.elementId}>{element.name}</span>)}</div>
        <p className="source-note">Select a hull to inspect it. Lanes and connectors are an SDE-derived visual approximation of the in-game tree; the public SDE supplies faction, class and hull membership, but not the complete in-game branch/order graph. Hull sizes remain a filter, not visual columns. Eligibility uses the private character snapshot when available.</p>
        <div className="eve-tree-canvas" aria-label={faction.name + ' Ship Tree visual layout'}>
          <svg className="eve-tree-progression-rail" width={treeMapWidth} height="56" viewBox={`0 0 ${treeMapWidth} 56`} role="img" aria-label="SDE-derived Ship Tree progression guide">
            <path d={`M ${treeLaneWidth / 2} 28 H ${treeMapWidth - treeLaneWidth / 2}`} />
            {treeLanes.map((lane, index) => <g key={String(lane.groupId)}><circle cx={treeLaneWidth / 2 + index * (treeLaneWidth + treeLaneGap)} cy="28" r="8" /><title>{lane.group?.name ?? 'Unassigned in SDE'}</title></g>)}
          </svg>
          <div className="eve-tree-map-columns" style={{ gridTemplateColumns: `repeat(${treeLanes.length}, ${treeLaneWidth}px)`, columnGap: `${treeLaneGap}px` }}>
            {treeLanes.map(({ group, groupId, ships: groupShips }) => (
              <section className="eve-tree-lane" key={String(groupId)}>
                <div className="eve-tree-lane-heading"><strong>{group?.name ?? 'Unassigned in SDE'}</strong><small>{groupShips.length} hull{groupShips.length === 1 ? '' : 's'} · SDE Ship Tree group</small></div>
                <div className="eve-tree-node-list">
                  {groupShips.map((ship) => <ShipNode key={ship.typeId} ship={ship} snapshot={snapshot} selected={selectedShipId === ship.typeId} onSelect={() => {
                    // The node is the primary navigation action; the Ship Browser owns
                    // the complete read-only detail view for the selected SDE hull.
                    setSelectedShipId(ship.typeId)
                    onOpenShip(ship.typeId)
                  }} />)}
                </div>
              </section>
            ))}
          </div>
        </div>
        <div className="eve-tree-legend"><span><i className="legend-dot can-fly" />Can fly</span><span><i className="legend-dot missing-skills" />Missing skills</span><span><i className="legend-dot unknown" />Eligibility unknown</span><span><i className="legend-tech tech-1" />Tech I</span><span><i className="legend-tech tech-2" />Tech II</span><span><i className="legend-tech tech-3" />Tech III</span></div>
        {selectedShip && <aside className="tree-selection"><div><p className="eyebrow">SELECTED HULL</p><h3>{selectedShip.name}</h3><p>{selectedShip.faction} · {selectedShip.shipTreeGroup ?? selectedShip.group} · Tech {formatTechLevel(selectedShip.techLevel)}</p></div><button type="button" onClick={() => onOpenShip(selectedShip.typeId)}>Open ship details</button></aside>}
      </div>
    </div>
  </section>
}
