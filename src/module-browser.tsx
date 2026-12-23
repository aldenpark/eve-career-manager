import { useEffect, useMemo, useState } from 'react'
import { evaluateFitEligibility } from '../packages/domain/fit-eligibility.mjs'
import { normalizeFitSelection, resolveFitModules, updateFitSelection } from '../packages/domain/fit-workbench.mjs'
import { normalizeFitLibrary, removeSavedFit, upsertSavedFit } from '../packages/domain/fit-library.mjs'
import { parseEftFit, serializeEftFit } from '../packages/domain/eft-fit.mjs'
import { parseModuleFilterState, serializeModuleFilterState } from '../packages/domain/module-filter-state.mjs'
import { moduleSlotType } from '../packages/domain/fit-structure.mjs'
import { evaluateShipEligibility, type CharacterSkillLevel, type EligibilityResult, type ShipPrerequisite } from './ship-eligibility'
import { filterModules } from './module-filter'
import shipCatalog from '../data/generated/ship-catalog.json'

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
type FitShip = { typeId: number; name: string; faction: string; group: string; techLevel: number | null; prerequisites: ShipPrerequisite[]; fitting: { cpuOutput: number | null; powergridOutput: number | null; calibration: number | null; highSlots: number | null; mediumSlots: number | null; lowSlots: number | null; rigSlots: number | null; turretHardpoints: number | null; launcherHardpoints: number | null } }
type SavedFit = { id: string; name: string; shipTypeId: number; selection: Array<{ typeId: number; quantity: number }>; createdAt: string | null }

const fitShips = shipCatalog.ships as FitShip[]
const fitLibraryStorageKey = 'eve-career-manager.fit-library.v1'

function readSavedFits(): SavedFit[] {
  if (typeof localStorage === 'undefined') return []
  try {
    return normalizeFitLibrary(JSON.parse(localStorage.getItem(fitLibraryStorageKey) ?? 'null')) as SavedFit[]
  } catch {
    return []
  }
}

function writeSavedFits(fits: SavedFit[]) {
  if (typeof localStorage !== 'undefined') localStorage.setItem(fitLibraryStorageKey, JSON.stringify(fits))
}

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

function evidenceClass(status: string): string {
  if (status === 'eligible' || status === 'valid') return 'eligible'
  if (status === 'ineligible' || status === 'invalid') return 'ineligible'
  return 'unknown'
}

function evidenceLabel(status: string): string {
  if (status === 'eligible') return 'Eligible'
  if (status === 'ineligible') return 'Blocked'
  if (status === 'valid') return 'Valid'
  if (status === 'invalid') return 'Invalid'
  return 'Unknown'
}

function normalizedCatalogName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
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
  const [fitShipId, setFitShipId] = useState(String(fitShips[0]?.typeId ?? ''))
  const [fitSelection, setFitSelection] = useState<Array<{ typeId: number; quantity: number }>>([])
  const [fitImportText, setFitImportText] = useState('')
  const [fitImportMessage, setFitImportMessage] = useState('')
  const [fitName, setFitName] = useState('')
  const [savedFitId, setSavedFitId] = useState('')
  const [savedFits, setSavedFits] = useState<SavedFit[]>(readSavedFits)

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
  const fitShip = fitShips.find((ship) => String(ship.typeId) === fitShipId) ?? null
  const selectedFitModules = useMemo(() => resolveFitModules(catalog?.modules ?? [], fitSelection), [catalog, fitSelection])
  const hullEligibility = fitShip ? evaluateShipEligibility(fitShip.prerequisites, snapshot?.skills, snapshot?.skillsStatus === 'available') : null
  const fitEligibility = fitShip ? evaluateFitEligibility({
    shipFitting: fitShip.fitting,
    modules: selectedFitModules,
    skills: snapshot?.skills,
    skillsComplete: snapshot?.skillsStatus === 'available',
  }) : null

  function importFitText() {
    const parsed = parseEftFit(fitImportText)
    const modulesByName = new Map((catalog?.modules ?? []).map((module) => [normalizedCatalogName(module.name), module]))
    const selected = parsed.modules.flatMap((entry) => {
      const module = modulesByName.get(normalizedCatalogName(entry.name))
      return module ? [{ typeId: module.typeId, quantity: entry.quantity }] : []
    })
    const unresolved = parsed.modules.filter((entry) => !modulesByName.has(normalizedCatalogName(entry.name))).map((entry) => entry.name)
    const ship = parsed.shipName ? fitShips.find((candidate) => normalizedCatalogName(candidate.name) === normalizedCatalogName(parsed.shipName ?? '')) : null
    if (ship) setFitShipId(String(ship.typeId))
    if (parsed.fitName) setFitName(parsed.fitName)
    setFitSelection(normalizeFitSelection(selected))
    const details = [`Imported ${selected.length}/${parsed.modules.length} module rows`]
    if (ship) details.push(`hull: ${ship.name}`)
    else if (parsed.shipName) details.push(`hull unresolved: ${parsed.shipName}`)
    if (unresolved.length > 0) details.push(`unresolved: ${[...new Set(unresolved)].join(', ')}`)
    if (parsed.warnings.length > 0) details.push(`warnings: ${parsed.warnings.join(' · ')}`)
    setFitImportMessage(details.join(' · '))
  }

  function saveCurrentFit() {
    if (!fitShip || !fitName.trim()) return
    const fit = { id: `fit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name: fitName, shipTypeId: fitShip.typeId, selection: fitSelection, createdAt: new Date().toISOString() }
    const next = upsertSavedFit(savedFits, fit) as SavedFit[]
    setSavedFits(next)
    writeSavedFits(next)
    setSavedFitId(fit.id)
    setFitImportMessage(`Saved browser-local fit: ${fitName.trim()}`)
  }

  function loadSavedFit() {
    const fit = savedFits.find((entry) => entry.id === savedFitId)
    if (!fit) return
    setFitShipId(String(fit.shipTypeId))
    setFitName(fit.name)
    setFitSelection(normalizeFitSelection(fit.selection))
    setFitImportMessage(`Loaded browser-local fit: ${fit.name}`)
  }

  function deleteSavedFit() {
    if (!savedFitId) return
    const next = removeSavedFit(savedFits, savedFitId) as SavedFit[]
    setSavedFits(next)
    writeSavedFits(next)
    setSavedFitId('')
    setFitImportMessage('Deleted browser-local fit')
  }

  function currentEftFitText() {
    if (!fitShip) return ''
    return serializeEftFit({
      shipName: fitShip.name,
      fitName: fitName.trim() || `${fitShip.name} fit`,
      modules: selectedFitModules.map((module) => ({ name: module.name, quantity: module.quantity })),
    })
  }

  async function copyEftFit() {
    const text = currentEftFitText()
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setFitImportMessage('Copied public EFT fit text to the clipboard')
    } catch {
      setFitImportText(text)
      setFitImportMessage('Clipboard access was unavailable; EFT fit text was placed in the import box')
    }
  }

  function downloadEftFit() {
    const text = currentEftFitText()
    if (!text || !fitShip) return
    const blobUrl = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = blobUrl
    link.download = `${fitShip.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'eve-fit'}.txt`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(blobUrl)
    setFitImportMessage('Downloaded public EFT fit text')
  }

  return <section className="panel module-browser" aria-label="Module browser">
    <div className="section-heading"><div><p className="eyebrow">PUBLIC SDE FITTING DATA</p><h2>Module catalogue</h2></div><span className="source-pill">{catalog?.coverage ?? 'Loading pinned SDE…'}</span></div>
    <p className="source-note">Module fitting status compares direct SDE skill prerequisites with the character’s active ESI levels. CPU, powergrid and calibration values are base module requirements. Public module filters are shareable; the character-dependent usability toggle stays local. Slot restrictions, charges, ship restrictions, clone rules and full fit validation are not inferred.</p>
    {loadError ? <p className="unknown-box">{loadError}</p> : !catalog ? <p className="source-note">Loading the pinned SDE module catalogue…</p> : <>
      <div className="filter-grid module-filters"><label>Search modules<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Afterburner, railgun, cloak…" /></label><label>Inventory group (SDE)<select value={group} onChange={(event) => setGroup(event.target.value)}><option value="all">All module groups</option>{groups.map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label><label>Technology (SDE)<select value={tech} onChange={(event) => setTech(event.target.value)}><option value="all">All technology levels</option><option value="1">Tech I</option><option value="2">Tech II</option><option value="3">Tech III</option></select></label><label>Meta group (SDE)<select value={meta} onChange={(event) => setMeta(event.target.value)}><option value="all">All meta groups</option>{metaGroups.map((entry) => <option value={entry} key={entry}>{entry}</option>)}</select></label></div>
      <div className="eligibility-row"><label className="disabled-control"><input type="checkbox" checked={onlyUsable} disabled={!snapshot?.skills || snapshot.skillsStatus !== 'available'} onChange={(event) => setOnlyUsable(event.target.checked)} /> Only modules I can use</label><span>{snapshot?.skillsStatus === 'available' ? 'Uses active skill levels from the latest snapshot.' : 'Connect a complete character snapshot to evaluate module prerequisites.'}</span><span>{visible.length} matching modules</span></div>
      <section className="fit-workbench" aria-label="Read-only fit workbench">
        <div className="section-heading"><div><p className="eyebrow">BROWSER-LOCAL FIT EVIDENCE</p><h3>Fit workbench</h3></div><span className="source-pill">No fit writes</span></div>
        <p className="source-note">Choose a hull and add public SDE modules to inspect slot, resource and direct skill evidence. This is a read-only browser-local fit; unknown data stays unknown and no clone, legal restriction, charge, drone, mode or Dogma result is inferred.</p>
        <div className="fit-library" aria-label="Browser-local fit library"><label>Fit name<input value={fitName} onChange={(event) => setFitName(event.target.value)} placeholder="e.g. Exploration" maxLength={80} /></label><button type="button" className="character-action secondary" disabled={!fitShip || !fitName.trim()} onClick={saveCurrentFit}>Save local fit</button><label>Saved local fits<select value={savedFitId} onChange={(event) => setSavedFitId(event.target.value)}><option value="">Choose a saved fit…</option>{savedFits.map((fit) => <option value={fit.id} key={fit.id}>{fit.name}</option>)}</select></label><button type="button" className="character-action secondary" disabled={!savedFitId} onClick={loadSavedFit}>Load</button><button type="button" className="text-button" disabled={!savedFitId} onClick={deleteSavedFit}>Delete</button></div>
        <div className="fit-import"><label>Paste EFT-style fit text<textarea value={fitImportText} onChange={(event) => setFitImportText(event.target.value)} placeholder="[Heron, Exploration]\nCore Probe Launcher I" rows={5} /></label><div className="fit-export-actions"><button type="button" className="character-action secondary" disabled={!catalog || !fitImportText.trim()} onClick={importFitText}>Import into local fit</button><button type="button" className="character-action secondary" disabled={!fitShip} onClick={() => void copyEftFit()}>Copy current fit as EFT</button><button type="button" className="character-action secondary" disabled={!fitShip} onClick={downloadEftFit}>Download current fit</button></div>{fitImportMessage && <p className="source-note">{fitImportMessage}</p>}</div>
        <label>Ship hull (SDE)<select value={fitShipId} onChange={(event) => setFitShipId(event.target.value)}><option value="">Choose a hull…</option>{fitShips.map((ship) => <option value={ship.typeId} key={ship.typeId}>{ship.name} · {ship.faction} · {ship.group} · Tech {ship.techLevel ?? 'Unknown'}</option>)}</select></label>
        {fitShip && fitEligibility && hullEligibility ? <>
          <div className="fit-evidence-grid">
            <div><span>Hull prerequisites</span><strong className={'status ' + hullEligibility.status}>{moduleStatus(hullEligibility)}</strong></div>
            <div><span>Fit structure</span><strong className={'status ' + evidenceClass(fitEligibility.fitStatus)}>{evidenceLabel(fitEligibility.fitStatus)}</strong></div>
            <div><span>Module skills</span><strong className={'status ' + evidenceClass(fitEligibility.skillStatus)}>{evidenceLabel(fitEligibility.skillStatus)}</strong></div>
            <div><span>Overall evidence</span><strong className={'status ' + evidenceClass(fitEligibility.status)}>{evidenceLabel(fitEligibility.status)}</strong></div>
          </div>
          <div className="fit-resource-grid"><div><span>CPU</span><strong>{formatValue(fitEligibility.structure.totals.cpu)} / {formatValue(fitShip.fitting.cpuOutput)}</strong></div><div><span>Powergrid</span><strong>{formatValue(fitEligibility.structure.totals.powergrid)} / {formatValue(fitShip.fitting.powergridOutput)}</strong></div><div><span>Calibration</span><strong>{formatValue(fitEligibility.structure.totals.calibration)} / {formatValue(fitShip.fitting.calibration)}</strong></div><div><span>Slots</span><strong>{Object.entries(fitEligibility.structure.slotCounts).map(([slot, count]) => `${slot} ${count}`).join(' · ')}</strong></div></div>
          <div className="fit-selected-modules"><div className="section-heading"><h4>Selected modules</h4><button type="button" className="text-button" onClick={() => setFitSelection([])} disabled={fitSelection.length === 0}>Clear fit</button></div>{selectedFitModules.length === 0 ? <p className="detail-muted">No modules selected. Add modules from the catalogue below.</p> : selectedFitModules.map((module) => <div className="fit-selected-module" key={module.typeId}><div><strong>{module.name}</strong><small>{moduleSlotLabel(module)} · SDE {module.typeId}</small></div><div className="fit-quantity-controls"><button type="button" aria-label={`Remove one ${module.name}`} onClick={() => setFitSelection((current) => updateFitSelection(current, module.typeId, -1))}>−</button><span>{module.quantity}</span><button type="button" aria-label={`Add one ${module.name}`} onClick={() => setFitSelection((current) => updateFitSelection(current, module.typeId, 1))}>+</button></div></div>)}</div>
          {(fitEligibility.failures.length > 0 || fitEligibility.unknowns.length > 0 || hullEligibility.missing.length > 0) && <div className="fit-evidence-issues">{hullEligibility.missing.length > 0 && <div><strong>Missing hull skills</strong><span>{hullEligibility.missing.map((requirement) => `${requirement.skillName} ${requirement.currentLevel}/${requirement.level}`).join(' · ')}</span></div>}{fitEligibility.missingSkills.length > 0 && <div><strong>Missing module skills</strong><span>{fitEligibility.missingSkills.map((requirement) => `${requirement.skillName} ${requirement.currentLevel}/${requirement.level}`).join(' · ')}</span></div>}{fitEligibility.failures.length > 0 && <div><strong>Blocking structure evidence</strong><span>{fitEligibility.failures.join(' · ')}</span></div>}{fitEligibility.unknowns.length > 0 && <div><strong>Unknown evidence</strong><span>{fitEligibility.unknowns.join(' · ')}</span></div>}</div>}
        </> : <p className="unknown-box">Choose a hull to evaluate the browser-local fit.</p>}
      </section>
      <div className="module-list">{visible.map((module) => { const eligibility = evaluateShipEligibility(module.prerequisites, snapshot?.skills, snapshot?.skillsStatus === 'available'); const selectedQuantity = fitSelection.find((entry) => entry.typeId === module.typeId)?.quantity ?? 0; return <article className="module-card" key={module.typeId}><div className="module-card-heading"><div><h3>{module.name}</h3><span>{module.group} · Tech {module.techLevel == null ? 'Unknown' : module.techLevel} · {module.metaGroup ?? 'Meta unknown'} · SDE {module.typeId}</span></div><strong className={'status ' + eligibility.status}>{moduleStatus(eligibility)}</strong></div><p>{module.description || 'SDE description unavailable.'}</p><div className="module-card-grid"><div><span>Slot (SDE effect)</span><b>{moduleSlotLabel(module)}</b></div><div><span>CPU usage</span><b>{formatValue(module.fitting.cpuUsage)} tf</b></div><div><span>Powergrid usage</span><b>{formatValue(module.fitting.powergridUsage)} MW</b></div><div><span>Calibration cost</span><b>{formatValue(module.fitting.calibrationCost)}</b></div></div><div className="module-prerequisites"><strong>Direct skill prerequisites</strong>{module.prerequisites.length > 0 ? module.prerequisites.map((requirement) => <span key={`${module.typeId}-${requirement.skillId}`}>{requirement.skillName} {requirement.level}/5</span>) : <span>None published in SDE</span>}{eligibility.status === 'ineligible' && <small>Missing: {eligibility.missing.map((requirement) => `${requirement.skillName} ${requirement.currentLevel}/${requirement.level}`).join(' · ')}</small>}</div><div className="module-card-actions"><button type="button" className="character-action secondary" onClick={() => setFitSelection((current) => updateFitSelection(current, module.typeId, 1))}>Add to fit</button>{selectedQuantity > 0 && <span>{selectedQuantity} selected</span>}</div></article> })}{visible.length === 0 && <p className="empty-state">No SDE modules match these filters.</p>}</div>
    </>}
    <footer className="record-footer"><span>Source: CCP Static Data Export {catalog?.sdeRelease ?? 'pinned release'}</span><span>Module fitting status is prerequisite-only, not fit validity</span></footer>
  </section>
}
