import { useEffect, useMemo, useState } from 'react'
import { parseModuleFilterState, serializeModuleFilterState } from '../packages/domain/module-filter-state.mjs'
import { moduleSlotType } from '../packages/domain/fit-structure.mjs'
import { evaluateShipEligibility, type CharacterSkillLevel, type EligibilityResult, type ShipPrerequisite } from './ship-eligibility'
import { filterModules } from './module-filter'

type ModuleRecord = {
  typeId: number
  name: string
  description: string
  group: string
  groupId: number
  techLevel: number | null
  metaGroup: string | null
  prerequisites: ShipPrerequisite[]
  effects: Array<{ effectId: number; isDefault: boolean }>
  fitting: { cpuUsage: number | null; powergridUsage: number | null; calibrationCost: number | null }
}
type ModuleCatalog = { coverage: string; sdeRelease: string; modules: ModuleRecord[] }
type CharacterSnapshot = { skillsStatus?: 'available' | 'unavailable' | 'denied-scope' | 'error' | 'unknown'; skills?: CharacterSkillLevel[] }

function formatValue(value: number | null): string {
  return value == null ? 'Unknown' : Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, '')
}

function moduleStatus(result: EligibilityResult): string {
  if (result.status === 'eligible') return 'Can use'
  if (result.status === 'ineligible') return `Missing ${result.missing.length} skill${result.missing.length === 1 ? '' : 's'}`
  return 'Eligibility unknown'
}

function moduleSlotLabel(module: ModuleRecord): string {
  const slot = moduleSlotType(module.effects)
  return slot ? `${slot[0].toUpperCase()}${slot.slice(1)} slot` : 'Slot unknown'
}

export function ModuleBrowser({ snapshot }: { snapshot: CharacterSnapshot | null }) {
  const [catalog, setCatalog] = useState<ModuleCatalog | null>(null)
  const [loadError, setLoadError] = useState('')
  const [initialFilters] = useState(() => parseModuleFilterState(window.location.search))
  const [search, setSearch] = useState(initialFilters.search)
  const [group, setGroup] = useState(initialFilters.group)
  const [tech, setTech] = useState(initialFilters.tech)
  const [meta, setMeta] = useState(initialFilters.meta)
  const [onlyUsable, setOnlyUsable] = useState(false)

  useEffect(() => {
    let cancelled = false
    // Keep the large public module catalogue out of the initial Firebase
    // Hosting payload; it is loaded only when the owner opens Fittings.
    void import('../data/generated/module-catalog.json').then((loaded) => {
      if (!cancelled) setCatalog((loaded.default ?? loaded) as ModuleCatalog)
    }).catch(() => {
      if (!cancelled) setLoadError('The public SDE module catalogue could not be loaded.')
    })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    // A character-dependent filter cannot remain active after its private
    // evidence disappears; otherwise an unavailable snapshot looks empty.
    if (snapshot?.skillsStatus !== 'available') setOnlyUsable(false)
  }, [snapshot?.skillsStatus])

  useEffect(() => {
    // Keep only public module filter keys in the URL. The usability toggle is
    // character-dependent and must stay local to the current browser state.
    const url = new URL(window.location.href)
    for (const key of ['moduleQ', 'moduleGroup', 'moduleTech', 'moduleMeta']) url.searchParams.delete(key)
    for (const [key, value] of serializeModuleFilterState({ search, group, tech, meta })) url.searchParams.set(key, value)
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  }, [group, meta, search, tech])

  const groups = useMemo(() => [...new Map((catalog?.modules ?? []).map((module) => [module.groupId, module.group])).entries()].sort((left, right) => left[1].localeCompare(right[1])), [catalog])
  const metaGroups = useMemo(() => [...new Set((catalog?.modules ?? []).map((module) => module.metaGroup).filter((value): value is string => Boolean(value)))].sort((left, right) => left.localeCompare(right)), [catalog])
  const visible = useMemo(() => {
    if (!catalog) return []
    return filterModules(catalog.modules, { search, group, tech, meta, onlyUsable }, snapshot?.skills, snapshot?.skillsStatus === 'available')
  }, [catalog, group, meta, onlyUsable, search, snapshot, tech])

  return <section className="panel module-browser" aria-label="Module browser">
    <div className="section-heading"><div><p className="eyebrow">PUBLIC SDE FITTING DATA</p><h2>Module catalogue</h2></div><span className="source-pill">{catalog?.coverage ?? 'Loading pinned SDE…'}</span></div>
    <p className="source-note">Module fitting status compares direct SDE skill prerequisites with the character’s active ESI levels. CPU, powergrid and calibration values are base module requirements. Public module filters are shareable; the character-dependent usability toggle stays local. Slot restrictions, charges, ship restrictions, clone rules and full fit validation are not inferred.</p>
    {loadError ? <p className="unknown-box">{loadError}</p> : !catalog ? <p className="source-note">Loading the pinned SDE module catalogue…</p> : <>
      <div className="filter-grid module-filters"><label>Search modules<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Afterburner, railgun, cloak…" /></label><label>Inventory group (SDE)<select value={group} onChange={(event) => setGroup(event.target.value)}><option value="all">All module groups</option>{groups.map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label><label>Technology (SDE)<select value={tech} onChange={(event) => setTech(event.target.value)}><option value="all">All technology levels</option><option value="1">Tech I</option><option value="2">Tech II</option><option value="3">Tech III</option></select></label><label>Meta group (SDE)<select value={meta} onChange={(event) => setMeta(event.target.value)}><option value="all">All meta groups</option>{metaGroups.map((entry) => <option value={entry} key={entry}>{entry}</option>)}</select></label></div>
      <div className="eligibility-row"><label className="disabled-control"><input type="checkbox" checked={onlyUsable} disabled={!snapshot?.skills || snapshot.skillsStatus !== 'available'} onChange={(event) => setOnlyUsable(event.target.checked)} /> Only modules I can use</label><span>{snapshot?.skillsStatus === 'available' ? 'Uses active skill levels from the latest snapshot.' : 'Connect a complete character snapshot to evaluate module prerequisites.'}</span><span>{visible.length} matching modules</span></div>
      <div className="module-list">{visible.map((module) => { const eligibility = evaluateShipEligibility(module.prerequisites, snapshot?.skills, snapshot?.skillsStatus === 'available'); return <article className="module-card" key={module.typeId}><div className="module-card-heading"><div><h3>{module.name}</h3><span>{module.group} · Tech {module.techLevel == null ? 'Unknown' : module.techLevel} · {module.metaGroup ?? 'Meta unknown'} · SDE {module.typeId}</span></div><strong className={'status ' + eligibility.status}>{moduleStatus(eligibility)}</strong></div><p>{module.description || 'SDE description unavailable.'}</p><div className="module-card-grid"><div><span>Slot (SDE effect)</span><b>{moduleSlotLabel(module)}</b></div><div><span>CPU usage</span><b>{formatValue(module.fitting.cpuUsage)} tf</b></div><div><span>Powergrid usage</span><b>{formatValue(module.fitting.powergridUsage)} MW</b></div><div><span>Calibration cost</span><b>{formatValue(module.fitting.calibrationCost)}</b></div></div><div className="module-prerequisites"><strong>Direct skill prerequisites</strong>{module.prerequisites.length > 0 ? module.prerequisites.map((requirement) => <span key={`${module.typeId}-${requirement.skillId}`}>{requirement.skillName} {requirement.level}/5</span>) : <span>None published in SDE</span>}{eligibility.status === 'ineligible' && <small>Missing: {eligibility.missing.map((requirement) => `${requirement.skillName} ${requirement.currentLevel}/${requirement.level}`).join(' · ')}</small>}</div></article> })}{visible.length === 0 && <p className="empty-state">No SDE modules match these filters.</p>}</div>
    </>}
    <footer className="record-footer"><span>Source: CCP Static Data Export {catalog?.sdeRelease ?? 'pinned release'}</span><span>Module fitting status is prerequisite-only, not fit validity</span></footer>
  </section>
}
