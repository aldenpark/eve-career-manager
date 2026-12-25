import { useEffect, useMemo, useState } from 'react'
import { evaluateShipEligibility, type CharacterSkillLevel, type ShipPrerequisite } from './ship-eligibility'
import { parseShipTreeState, serializeShipTreeState } from '../packages/domain/ship-tree-state.mjs'
import { getShipTreeLayout, layoutGroupIds } from '../packages/domain/ship-tree-layout.mjs'
import { calculateShipMastery } from '../packages/domain/ship-mastery.mjs'
import { allShipTraits, getShipFilterOptions, shipMatchesFilters, type ShipRecord } from '../packages/domain/ship-catalog'
import { filledSkillBoxes, shipTreeGroupRequirementsMet, shipTreeSkillProgress, skillLevelLabel } from './ship-tree-skills.ts'
import shipCatalog from '../data/generated/ship-catalog.json'

type ShipTreeElement = { position: number; elementId: number; name: string }
type ShipTreeFaction = { factionId: number; name: string; description: string; icon?: string; elements: ShipTreeElement[] }
type ShipTreePrerequisite = { factionId: number; skills: { skillId: number; level: number; display: boolean }[] }
type ShipTreeGroup = { id: number; name: string; description: string; elements: ShipTreeElement[]; prerequisites?: ShipTreePrerequisite[] }
type ShipMastery = { typeId: number; levels: { level: number; certificateIds: number[] }[] }
type MasteryCertificate = { certificateId: number; name: string | null; skills: { skillId: number; skillName: string | null; basic: number; standard: number; improved: number; advanced: number; elite: number }[] }
type TreeShip = ShipRecord & { typeId: number; prerequisites: ShipPrerequisite[] }
type TreeSnapshot = { skills?: CharacterSkillLevel[]; skillsStatus?: string }
type LayoutNode = { x: number; y: number; groupId: number | null; factionId: number | null }
type LayoutEdge = { from: { x: number; y: number }; to: { x: number; y: number } }
type TreeLayout = { nodes: LayoutNode[]; edges: LayoutEdge[] }

const ships = shipCatalog.ships as TreeShip[]
const shipTreeFactions = shipCatalog.shipTreeFactions as ShipTreeFaction[]
const shipTreeGroups = shipCatalog.shipTreeGroups as ShipTreeGroup[]
const shipMasteries = new Map((shipCatalog.masteries as ShipMastery[]).map((mastery) => [mastery.typeId, mastery]))
const masteryCertificates = shipCatalog.certificates as MasteryCertificate[]
const sdeSkillsById = new Map(shipCatalog.skills.map((skill) => [skill.skillId, skill.name]))
const treeGroupsById = new Map(shipTreeGroups.map((group) => [group.id, group]))
const bandOrder = ['Small', 'Medium', 'Large', 'X-Large', 'Unclassified']
const bandLabels: Record<string, string> = { Small: 'Small hulls', Medium: 'Medium hulls', Large: 'Large hulls', 'X-Large': 'X-Large hulls', Unclassified: 'Unclassified' }
const cellSize = 24
const groupBoxSize = 48
const shipGap = 3
const maxShipsPerRow = 3

function formatTechLevel(level: number | null): string {
  return level === 1 ? 'I' : level === 2 ? 'II' : level === 3 ? 'III' : '?'
}

function factionGlyph(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase() || '??'
}

function treeBand(group: ShipTreeGroup | undefined): string {
  return bandOrder.find((band) => group?.elements.some((element) => element.name === band)) ?? 'Unclassified'
}

function eligibilityLabel(status: string): string {
  return status === 'eligible' ? 'Can fly' : status === 'ineligible' ? 'Missing skills' : 'Unknown'
}

function treeSkillLevels(snapshot: TreeSnapshot | null, skillId: number): { active?: number; trained?: number } {
  if (!snapshot?.skills) return {}
  const skill = snapshot.skills.find((entry) => Number(entry.skillId) === skillId)
  if (!skill) return snapshot.skillsStatus === 'available' ? { active: 0, trained: 0 } : {}
  return { active: skill.activeLevel, trained: skill.trainedLevel }
}

function hullRequirementState(requirement: ShipPrerequisite, snapshot: TreeSnapshot | null): 'met' | 'missing' | 'unknown' {
  const active = treeSkillLevels(snapshot, requirement.skillId).active
  if (snapshot?.skillsStatus !== 'available' || active == null) return 'unknown'
  return active >= requirement.level ? 'met' : 'missing'
}

function treeSkillLevel(level?: number): string {
  return level == null ? 'Unknown' : `${level}/5`
}

function eveImageUrl(category: 'types' | 'corporations', id: number, variation: 'render' | 'logo', size: number): string {
  return `https://images.evetech.net/${category}/${id}/${variation}?size=${size}`
}

function shipSize(ship: TreeShip): number {
  const sizeClass = ship.attributes?.['1547'] ?? 1
  return 64 + Math.max(0, Math.min(3, sizeClass) - 1) * 8
}

function groupShipLayout(node: LayoutNode, groupShips: TreeShip[]) {
  const size = Math.max(...groupShips.map(shipSize), 64)
  const columns = Math.min(maxShipsPerRow, Math.max(groupShips.length, 1))
  const rows = Math.ceil(groupShips.length / maxShipsPerRow)
  const groupX = node.x * cellSize
  const groupY = node.y * cellSize
  return {
    size,
    columns,
    rows,
    groupX,
    groupY,
    left: groupX - groupBoxSize / 2,
    right: groupX + groupBoxSize / 2 + columns * size + (columns - 1) * shipGap + 10,
    top: groupY - groupBoxSize / 2 - 28,
    bottom: groupY + groupBoxSize / 2 + rows * size + (rows - 1) * shipGap + 28,
  }
}

function groupReadiness(group: ShipTreeGroup | undefined, factionId: number, snapshot: TreeSnapshot | null) {
  const sdeSkills = group?.prerequisites?.find((entry) => entry.factionId === factionId)?.skills ?? []
  const skills = sdeSkills
    .map((entry) => ({ ...entry, skillName: sdeSkillsById.get(entry.skillId) ?? `SDE skill ${entry.skillId}` })) ?? []
  const progress = shipTreeSkillProgress(skills, snapshot?.skills, snapshot?.skillsStatus === 'available')
  const displayedSkillIds = new Set(sdeSkills.filter((entry) => entry.display !== false).map((entry) => entry.skillId))
  const displayedProgress = progress.filter((skill) => displayedSkillIds.has(skill.skillId))
  if (skills.length === 0 || snapshot?.skillsStatus !== 'available') return { status: 'unknown', completed: 0, required: skills.length, label: skills.length === 0 ? 'No SDE gate listed' : 'Character skills unavailable', progress: displayedProgress, gateProgress: progress }
  const completed = progress.filter((skill) => skill.state === 'met').length
  const eligible = shipTreeGroupRequirementsMet(progress, true)
  return { status: eligible ? 'eligible' : 'ineligible', completed, required: skills.length, label: `${completed}/${skills.length} Ship Tree gate skills met`, progress: displayedProgress, gateProgress: progress }
}

function mapPath(edge: LayoutEdge): string {
  const x1 = edge.from.x * cellSize
  const y1 = edge.from.y * cellSize
  const x2 = edge.to.x * cellSize
  const y2 = edge.to.y * cellSize
  if (Math.abs(y1 - y2) < 1) return `M ${x1} ${y1} H ${x2}`
  const midpoint = x1 + Math.sign(x2 - x1 || 1) * Math.min(22, Math.abs(x2 - x1) / 2)
  return `M ${x1} ${y1} H ${midpoint} V ${y2} H ${x2}`
}

function ShipMapNode({ ship, x, y, snapshot, selected, onSelect }: { ship: TreeShip; x: number; y: number; snapshot: TreeSnapshot | null; selected: boolean; onSelect: () => void }) {
  const eligibility = evaluateShipEligibility(ship.prerequisites, snapshot?.skills, snapshot?.skillsStatus === 'available')
  const mastery = calculateShipMastery(shipMasteries.get(ship.typeId), masteryCertificates, snapshot?.skills, snapshot?.skillsStatus === 'available')
  const currentMasteryLevel = skillLevelLabel(mastery)
  const traits = allShipTraits(ship).slice(0, 2).map((trait) => trait.text).join(' · ')
  const size = shipSize(ship)
  const handleKeyDown = (event: React.KeyboardEvent<SVGGElement>) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect() } }
  return <g className={'eve-isis-ship ' + (selected ? 'selected' : '') + ' ' + eligibility.status} role="button" tabIndex={0} aria-label={`${ship.name}. ${eligibilityLabel(eligibility.status)}${currentMasteryLevel ? `. Mastery ${currentMasteryLevel}.` : ''}`} onClick={onSelect} onKeyDown={handleKeyDown}>
    <title>{ship.name} · {ship.shipTreeGroup ?? ship.group} · {eligibilityLabel(eligibility.status)}{currentMasteryLevel ? ` · Mastery ${currentMasteryLevel}` : ''}{traits ? ` · ${traits}` : ''}</title>
    <rect className="eve-isis-ship-frame" x={x} y={y} width={size} height={size + 25} rx="2" />
    <text className="eve-isis-ship-fallback" x={x + size / 2} y={y + size / 2 + 4} textAnchor="middle">{ship.name.slice(0, 2).toUpperCase()}</text>
    <image href={eveImageUrl('types', ship.typeId, 'render', 64)} x={x + 3} y={y + 3} width={size - 6} height={size - 6} preserveAspectRatio="xMidYMid meet" />
    <rect className={'eve-isis-tech tech-' + (ship.techLevel ?? 'unknown')} x={x + 4} y={y + 4} width="19" height="13" rx="1" />
    <text className="eve-isis-tech-label" x={x + 13.5} y={y + 13} textAnchor="middle">T{formatTechLevel(ship.techLevel)}</text>
    {currentMasteryLevel && <>
      <rect className="eve-isis-ship-mastery-level-bg" x={x + size - 23} y={y + 4} width="19" height="13" rx="1" />
      <text className="eve-isis-ship-mastery-level" x={x + size - 13.5} y={y + 13} textAnchor="middle">{currentMasteryLevel}</text>
    </>}
    <text className="eve-isis-ship-label" x={x + size / 2} y={y + size + 17} textAnchor="middle">{ship.name}</text>
    <rect className={'eve-isis-ship-status ' + eligibility.status} x={x + 4} y={y + size + 20} width={size - 8} height="2" rx="1" />
  </g>
}

function FactionMapNode({ faction, x, y }: { faction: ShipTreeFaction | undefined; x: number; y: number }) {
  if (!faction) return null
  const pixelX = x * cellSize
  const pixelY = y * cellSize
  return <g className="eve-isis-linked-faction" aria-label={`${faction.name} prerequisite faction`}>
    <title>{faction.name} prerequisite faction</title>
    <rect x={pixelX - 21} y={pixelY - 21} width="42" height="42" rx="3" />
    <text className="eve-isis-faction-fallback" x={pixelX} y={pixelY + 4} textAnchor="middle">{factionGlyph(faction.name)}</text>
    <image href={eveImageUrl('corporations', faction.factionId, 'logo', 64)} x={pixelX - 18} y={pixelY - 18} width="36" height="36" preserveAspectRatio="xMidYMid meet" />
  </g>
}

function GroupMapNode({ node, group, groupShips, factionId, snapshot, selectedShipId, onOpenShip }: { node: LayoutNode; group: ShipTreeGroup | undefined; groupShips: TreeShip[]; factionId: number; snapshot: TreeSnapshot | null; selectedShipId: number | null; onOpenShip: (shipId: number) => void }) {
  if (!group) return null
  const layout = groupShipLayout(node, groupShips)
  const readiness = groupReadiness(group, factionId, snapshot)
  const groupX = layout.groupX
  const groupY = layout.groupY
  const iconX = groupX - groupBoxSize / 2
  const iconY = groupY - groupBoxSize / 2
  // A group is only visually progressed after every SDE prerequisite is met.
  // This prevents a partially trained racial hull skill from masquerading as
  // a usable group bonus; the ship tile still reports its own trained level.
  const visibleProgress = readiness.status === 'eligible' ? readiness.progress : []
  return <g className={'eve-isis-group ' + readiness.status} aria-label={`${group.name} ship group`}>
    <title>{group.name}: {readiness.label}. {readiness.gateProgress.map((skill) => `${skill.skillName} ${skillLevelLabel(skill.trainedLevel) || '0'}/5`).join('; ')}</title>
    <rect className="eve-isis-group-core" x={iconX} y={iconY} width={groupBoxSize} height={groupBoxSize} rx="3" />
    <text className="eve-isis-group-glyph" x={groupX} y={groupY + 6} textAnchor="middle">{group.name.slice(0, 2).toUpperCase()}</text>
    <text className="eve-isis-group-label" x={iconX} y={iconY - 8}>{group.name}</text>
    {visibleProgress.map((skill, row) => {
      const rowY = iconY + groupBoxSize + 6 + row * 9
      const filled = filledSkillBoxes(skill.trainedLevel)
      if (filled === 0) return null
      // Group rows visualize trained levels only; missing requirements belong
      // to the ship/group eligibility state, not to these progress boxes.
      return <g key={skill.skillId} aria-label={`${skill.skillName} ${skillLevelLabel(skill.trainedLevel) || '0'}/5`}>
        <title>{skill.skillName}: trained {skill.trainedLevel == null ? 'unknown' : `${skill.trainedLevel}/5`} · required {skill.level}/5</title>
        {Array.from({ length: filled }, (_, index) => <rect className="eve-isis-group-bar trained" key={index} x={iconX + index * 10 + 1} y={rowY + 1} width="8" height="4" />)}
      </g>
    })}
    {groupShips.map((ship, index) => {
      const column = index % maxShipsPerRow
      const row = Math.floor(index / maxShipsPerRow)
      const x = groupX + groupBoxSize / 2 + 8 + column * (layout.size + shipGap)
      const y = groupY - layout.size / 2 + row * (layout.size + shipGap)
      return <ShipMapNode key={ship.typeId} ship={ship} x={x} y={y} snapshot={snapshot} selected={selectedShipId === ship.typeId} onSelect={() => onOpenShip(ship.typeId)} />
    })}
  </g>
}

function HullSkillRequirements({ ship, snapshot }: { ship: TreeShip; snapshot: TreeSnapshot | null }) {
  return <section className="tree-selection-skills" aria-label="Hull skill requirements">
    <div className="tree-selection-skills-heading"><strong>Hull skill requirements</strong><span>Direct SDE requirements</span></div>
    {ship.prerequisites.length === 0 ? <p>No direct hull skill requirements are present in this SDE record.</p> : <div className="tree-selection-skill-list">{ship.prerequisites.map((requirement) => {
      const levels = treeSkillLevels(snapshot, requirement.skillId)
      const state = hullRequirementState(requirement, snapshot)
      const status = state === 'met' ? 'Requirement met' : state === 'missing' ? 'Missing' : 'Skill data unavailable'
      return <div className={'tree-selection-skill ' + state} key={requirement.skillId}><div><strong>{requirement.skillName}</strong><small>Required {requirement.level}/5 · Active {treeSkillLevel(levels.active)} · Trained {treeSkillLevel(levels.trained)}</small></div><em>{status}</em></div>
    })}</div>}
    <small className="tree-selection-skills-note">The group rows show displayed SDE Ship Tree skills only after every SDE prerequisite for that group is met. They are separate from this hull's direct requirements.</small>
  </section>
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
  const [zoom, setZoom] = useState(1)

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
  const bandOptions = useMemo(() => bandOrder.filter((band) => allFactionShips.some((ship) => treeBand(ship.shipTreeGroupId == null ? undefined : treeGroupsById.get(ship.shipTreeGroupId)) === band)), [allFactionShips])
  const techOptions = useMemo(() => [...new Set(allFactionShips.map((ship) => ship.techLevel).filter((level): level is number => level != null))].sort((left, right) => left - right), [allFactionShips])
  const factionShips = useMemo(() => allFactionShips.filter((ship) => shipMatchesFilters(ship, { search, treeGroup: treeGrouping, group: hullType, tech }) && (hullBand === 'all' || treeBand(ship.shipTreeGroupId == null ? undefined : treeGroupsById.get(ship.shipTreeGroupId)) === hullBand)), [allFactionShips, hullBand, hullType, search, tech, treeGrouping])
  const layout = useMemo(() => getShipTreeLayout(faction?.factionId ?? 0) as TreeLayout, [faction?.factionId])
  const layoutGroups = useMemo(() => layoutGroupIds(layout) as Set<number>, [layout])
  const factionShipsByGroup = useMemo(() => new Map<number, TreeShip[]>([...layoutGroups].map((groupId) => [groupId, factionShips.filter((ship) => ship.shipTreeGroupId === groupId).sort((left, right) => (left.techLevel ?? 99) - (right.techLevel ?? 99) || left.name.localeCompare(right.name))])), [factionShips, layoutGroups])
  const selectedShip = factionShips.find((ship) => ship.typeId === selectedShipId)
  const unplacedShips = factionShips.filter((ship) => ship.shipTreeGroupId == null || !layoutGroups.has(ship.shipTreeGroupId))
  const mapGeometry = useMemo(() => {
    let minX = -80
    let minY = -80
    let maxX = 80
    let maxY = 80
    for (const node of layout.nodes) {
      if (node.groupId != null) {
        const bounds = groupShipLayout(node, factionShipsByGroup.get(node.groupId) ?? [])
        minX = Math.min(minX, bounds.left)
        minY = Math.min(minY, bounds.top)
        maxX = Math.max(maxX, bounds.right)
        maxY = Math.max(maxY, bounds.bottom)
      } else {
        const x = node.x * cellSize
        const y = node.y * cellSize
        minX = Math.min(minX, x - 28)
        minY = Math.min(minY, y - 28)
        maxX = Math.max(maxX, x + 28)
        maxY = Math.max(maxY, y + 28)
      }
    }
    return { x: minX - 48, y: minY - 48, width: maxX - minX + 96, height: maxY - minY + 96 }
  }, [factionShipsByGroup, layout.nodes])
  const hasFilters = Boolean(search.trim() || treeGrouping !== 'all' || hullType !== 'all' || hullBand !== 'all' || tech !== 'all')
  const resetFilters = () => { setSearch(''); setTreeGrouping('all'); setHullType('all'); setHullBand('all'); setTech('all'); setSelectedShipId(null) }
  const selectFaction = (nextFactionId: number) => { setFactionId(nextFactionId); resetFilters(); setZoom(1) }

  if (!faction) return <section className="panel ship-tree" aria-label="Ship Tree"><p className="empty-state">No public Ship Tree faction data is available.</p></section>

  return <section className="panel ship-tree eve-ship-tree" aria-label="Ship Tree">
    <div className="section-heading"><div><p className="eyebrow">INTERBUS SHIP IDENTIFICATION SYSTEM</p><h2>Ship Tree</h2></div><span className="source-pill">{shipTreeFactions.length} factions · {factionShips.length}{hasFilters ? ` of ${allFactionShips.length}` : ''} hulls</span></div>
    <div className="eve-tree-shell">
      <aside className="eve-tree-faction-rail" aria-label="Ship Tree factions">
        <span className="eve-tree-rail-label">Factions</span>
        <div className="eve-tree-faction-list">{shipTreeFactions.map((entry) => <button className={'eve-tree-faction ' + (entry.factionId === faction.factionId ? 'selected' : '')} type="button" key={entry.factionId} aria-label={entry.name + ' Ship Tree'} aria-pressed={entry.factionId === faction.factionId} title={entry.name} onClick={() => selectFaction(entry.factionId)}><span className="eve-tree-faction-logo"><img src={eveImageUrl('corporations', entry.factionId, 'logo', 64)} alt="" loading="lazy" />{factionGlyph(entry.name)}</span><small>{entry.name}</small></button>)}</div>
      </aside>
      <div className="eve-tree-main">
        <header className="eve-tree-header"><div><p className="eyebrow">SELECTED FACTION</p><h3>{faction.name}</h3><p>{faction.description || 'No SDE faction description is available.'}</p></div><div className="eve-tree-controls"><label>Find a hull or class<input type="search" value={search} placeholder="Search ships…" onChange={(event) => { setSearch(event.target.value); setSelectedShipId(null) }} /></label><label>Faction (SDE)<select value={String(faction.factionId)} onChange={(event) => selectFaction(Number(event.target.value))}>{shipTreeFactions.map((entry) => <option value={entry.factionId} key={entry.factionId}>{entry.name}</option>)}</select></label></div></header>
        <div className="eve-tree-filters"><label>Hull type (SDE inventory group)<select value={hullType} onChange={(event) => { setHullType(event.target.value); setSelectedShipId(null) }}><option value="all">All hull types</option>{filterOptions.groups.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label><label>Ship Tree grouping (SDE)<select value={treeGrouping} onChange={(event) => { setTreeGrouping(event.target.value); setSelectedShipId(null) }}><option value="all">All Ship Tree groupings</option>{filterOptions.treeGroups.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label><label>Hull size band (SDE-derived)<select value={hullBand} onChange={(event) => { setHullBand(event.target.value); setSelectedShipId(null) }}><option value="all">All hull size bands</option>{bandOptions.map((band) => <option value={band} key={band}>{bandLabels[band]}</option>)}</select></label><label>Technology (SDE)<select value={tech} onChange={(event) => { setTech(event.target.value); setSelectedShipId(null) }}><option value="all">All technology levels</option>{techOptions.map((level) => <option value={level} key={level}>Tech {formatTechLevel(level)}</option>)}</select></label></div>
        <div className="eve-tree-filter-actions"><span>{factionShips.length} matching hull{factionShips.length === 1 ? '' : 's'} in {faction.name}</span>{hasFilters && <button className="text-button" type="button" onClick={resetFilters}>Reset Ship Tree filters</button>}</div>
        <div className="eve-tree-characteristics"><span>Faction characteristics</span>{[...(faction.elements ?? [])].sort((left, right) => left.position - right.position).map((element) => <span className="filter-chip" key={element.elementId}>{element.name}</span>)}</div>
        <p className="source-note">This map follows the ISIS layout model: smaller hulls progress left-to-right, Tech II/III branches rise above their base progression, and faction links remain visible. Coordinates and links are community layout evidence; ship membership, requirements, traits and eligibility remain pinned SDE/ESI data.</p>
        <div className="eve-tree-map-toolbar"><span>Scroll to pan · zoom changes map scale</span><div><button type="button" onClick={() => setZoom((value) => Math.max(.5, value - .1))} aria-label="Zoom out">−</button><button type="button" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button><button type="button" onClick={() => setZoom((value) => Math.min(1.8, value + .1))} aria-label="Zoom in">+</button></div></div>
        <div className="eve-tree-canvas" aria-label={faction.name + ' Ship Tree visual layout'}>
          <svg className="eve-isis-map" width={mapGeometry.width * zoom} height={mapGeometry.height * zoom} viewBox={`${mapGeometry.x} ${mapGeometry.y} ${mapGeometry.width} ${mapGeometry.height}`} role="img" aria-label={`${faction.name} ISIS Ship Tree`}>
            <g className="eve-isis-links">{layout.edges.map((edge, index) => <path key={index} d={mapPath(edge)} />)}</g>
            <g className="eve-isis-nodes">{layout.nodes.map((node, index) => node.groupId != null ? <GroupMapNode key={`${node.groupId}-${index}`} node={node} group={treeGroupsById.get(node.groupId)} groupShips={factionShipsByGroup.get(node.groupId) ?? []} factionId={faction.factionId} snapshot={snapshot} selectedShipId={selectedShipId} onOpenShip={(shipId) => { setSelectedShipId(shipId); onOpenShip(shipId) }} /> : node.factionId != null ? <FactionMapNode key={`${node.factionId}-${index}`} faction={shipTreeFactions.find((entry) => entry.factionId === node.factionId)} x={node.x} y={node.y} /> : null)}</g>
          </svg>
        </div>
        <div className="eve-tree-legend"><span><i className="legend-dot can-fly" />Can fly</span><span><i className="legend-dot missing-skills" />Missing skills</span><span><i className="legend-dot unknown" />Eligibility unknown</span><span><i className="legend-tech tech-1" />Tech I</span><span><i className="legend-tech tech-2" />Tech II</span><span><i className="legend-tech tech-3" />Tech III</span><span>Group rows = SDE skill levels</span></div>
        {unplacedShips.length > 0 && <details className="eve-tree-unplaced"><summary>{unplacedShips.length} hull{unplacedShips.length === 1 ? '' : 's'} not placed by the community ISIS layout</summary><div>{unplacedShips.map((ship) => <button type="button" key={ship.typeId} onClick={() => { setSelectedShipId(ship.typeId); onOpenShip(ship.typeId) }}>{ship.name}</button>)}</div></details>}
        {selectedShip && <aside className="tree-selection"><div><p className="eyebrow">SELECTED HULL</p><h3>{selectedShip.name}</h3><p>{selectedShip.faction} · {selectedShip.shipTreeGroup ?? selectedShip.group} · Tech {formatTechLevel(selectedShip.techLevel)}</p></div><button type="button" onClick={() => onOpenShip(selectedShip.typeId)}>Open ship details</button><HullSkillRequirements ship={selectedShip} snapshot={snapshot} /></aside>}
      </div>
    </div>
  </section>
}
