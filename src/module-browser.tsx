import { useEffect, useMemo, useState } from 'react'
import { collection, deleteDoc, doc, getDocs, getFirestore, setDoc } from 'firebase/firestore'
import { parseModuleFilterState, serializeModuleFilterState } from '../packages/domain/module-filter-state.mjs'
import { validateFitResources } from '../packages/domain/fit-validation.mjs'
import { parseEftFit, type EftFit, type FittingImportEntry } from '../packages/domain/fitting-import.mjs'
import { resolveEftFit, type ResolvedEftFit } from '../packages/domain/fitting-resolver.mjs'
import { buildPersonalFitRecord, normalizePersonalFitRecord, type PersonalFitRecord } from '../packages/domain/personal-fit.mjs'
import { evaluateShipEligibility, type CharacterSkillLevel, type EligibilityResult, type ShipPrerequisite } from './ship-eligibility'
import { type CloneGrade } from '../packages/domain/clone-eligibility.mjs'
import { filterModules } from './module-filter'
import { getSignedInOwner, signInOwner } from './auth'
import { firebaseApp } from './firebase'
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
  fitting: { cpuUsage: number | null; powergridUsage: number | null; calibrationCost: number | null }
  slot: 'high' | 'medium' | 'low' | 'rig' | 'service' | 'subsystem' | null
  requiresTurretHardpoint: boolean
  requiresLauncherHardpoint: boolean
}
type FitModule = ModuleRecord & { quantity: number }
type SavedFit = PersonalFitRecord & { id: string }
type ModuleCatalog = { coverage: string; sdeRelease: string; modules: ModuleRecord[] }
type ShipRecord = { typeId: number; name: string; faction: string; shipTreeGroup: string | null; group: string; fitting: { cpuOutput: number | null; powergridOutput: number | null; calibration: number | null; highSlots: number | null; mediumSlots: number | null; lowSlots: number | null; rigSlots: number | null; serviceSlots: number | null; subsystemSlots: number | null; turretHardpoints: number | null; launcherHardpoints: number | null; droneCapacity: number | null; droneBandwidth: number | null } }
type CharacterSnapshot = { skillsStatus?: 'available' | 'unavailable' | 'denied-scope' | 'error' | 'unknown'; skills?: CharacterSkillLevel[] }

const ships = shipCatalog.ships as ShipRecord[]
const cloneGrades = shipCatalog.cloneGrades as CloneGrade[]
const ownerFirestore = getFirestore(firebaseApp)

function formatValue(value: number | null): string {
  return value == null ? 'Unknown' : Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, '')
}

function moduleStatus(result: EligibilityResult): string {
  if (result.status === 'eligible') return 'Can use'
  if (result.status === 'ineligible') return `Missing ${result.missing.length} skill${result.missing.length === 1 ? '' : 's'}`
  return 'Eligibility unknown'
}

function resourceStatusLabel(status: 'within' | 'exceeded' | 'unknown'): string {
  return status === 'within' ? 'Within base limit' : status === 'exceeded' ? 'Over base limit' : 'Unknown'
}

function resourceValue(value: number | null): string {
  return value == null ? 'Unknown' : formatValue(value)
}

function structureStatusLabel(status: 'within' | 'exceeded' | 'unknown'): string {
  return status === 'within' ? 'Within SDE limit' : status === 'exceeded' ? 'Over SDE limit' : 'Unknown'
}

function ImportedFitRows({ label, entries }: { label: string; entries: FittingImportEntry[] }) {
  if (entries.length === 0) return null
  return <div className="fit-import-section"><strong>{label}</strong>{entries.map((entry, index) => <span key={`${entry.name}-${index}`}>{entry.name}{entry.quantity > 1 ? ` ×${entry.quantity}` : ''}{entry.offline ? ' · offline source flag' : ''}</span>)}</div>
}

function FittingImportPanel({ modules, savedFits, fitStorageStatus, fitStorageError, onApply, onSave, onDelete }: { modules: ModuleRecord[]; savedFits: SavedFit[]; fitStorageStatus: 'loading' | 'ready' | 'not-signed-in' | 'error'; fitStorageError: string; onApply: (shipId: number, fitModules: FitModule[]) => void; onSave: (fit: EftFit, rawText: string) => Promise<void>; onDelete: (fitId: string) => Promise<void> }) {
  const [text, setText] = useState('')
  const [fit, setFit] = useState<EftFit | null>(null)
  const [resolution, setResolution] = useState<ResolvedEftFit | null>(null)

  function importFit() {
    // Keep pasted fit text local. The parser returns source warnings instead
    // of guessing omitted slot sections or whether inventory is cargo/drones.
    setFit(parseEftFit(text))
    setResolution(null)
  }

  function applyResolvedFit() {
    if (!resolution || resolution.status !== 'resolved' || resolution.hull.typeId == null) return
    const fitModules = resolution.modules.flatMap(({ entry, resolution: moduleResolution }) => {
      const module = modules.find((candidate) => candidate.typeId === moduleResolution.typeId)
      return module ? [{ ...module, quantity: entry.quantity }] : []
    })
    onApply(resolution.hull.typeId, fitModules)
  }

  return <section className="fit-import-panel" aria-label="EFT fitting import"><div className="fit-import-heading"><div><p className="eyebrow">USER-ENTERED FIT</p><h3>EFT fit import</h3></div><span className="source-pill">Private owner data</span></div><p className="source-note">Paste the text copied from EVE’s fitting window. Parsing stays local. Saving asks for owner Google sign-in and writes only the allowlisted fit text/status to private Firestore; it does not write to EVE.</p><textarea value={text} onChange={(event) => setText(event.target.value)} placeholder="[Ship name, fitting name]\nLow slot module\n\nMedium slot module" aria-label="EFT fitting text" rows={6} /><div className="fit-import-actions"><button type="button" onClick={importFit} disabled={text.trim() === ''}>Parse EFT fit</button><button type="button" className="text-button" onClick={() => { setText(''); setFit(null); setResolution(null) }} disabled={text === '' && fit == null}>Clear</button>{fit?.status !== 'invalid' && <button type="button" className="text-button" onClick={() => setResolution(fit ? resolveEftFit(fit, ships, modules) : null)} disabled={!fit}>Resolve exact SDE names</button>}{resolution?.status === 'resolved' && <button type="button" className="text-button" onClick={applyResolvedFit}>Apply resolved fit</button>}{fit?.status !== 'invalid' && fit && <button type="button" className="text-button" onClick={() => void onSave(fit, text)}>Save private fit</button>}</div>{fit && <div className="fit-import-result"><div className="fit-import-result-heading"><strong>{fit.hullName ?? 'Invalid fit'}</strong><span>{fit.fittingName ?? 'No fitting name'} · {fit.status}</span></div>{fit.warnings.map((warning) => <p className="unknown-box" key={warning}>{warning}</p>)}{resolution && <p className={`fit-import-resolution ${resolution.status}`}><strong>SDE resolution: {resolution.status}</strong> · {resolution.unresolvedModules} unresolved slot module{resolution.unresolvedModules === 1 ? '' : 's'}. Inventory rows remain unclassified.</p>}{resolution?.hull.status !== 'resolved' && resolution && <p className="unknown-box">Hull name was not resolved uniquely against the pinned SDE ship catalogue.</p>}<div className="fit-import-sections"><ImportedFitRows label="Low slots" entries={fit.slots.low} /><ImportedFitRows label="Medium slots" entries={fit.slots.medium} /><ImportedFitRows label="High slots" entries={fit.slots.high} /><ImportedFitRows label="Rig slots" entries={fit.slots.rig} /><ImportedFitRows label="Subsystems" entries={fit.slots.subsystem} /><ImportedFitRows label="Services" entries={fit.slots.service} /><ImportedFitRows label="Drones" entries={fit.drones} /><ImportedFitRows label="Cargo" entries={fit.cargo} /><ImportedFitRows label="Unclassified inventory" entries={fit.unclassifiedItems} /></div></div>}<div className="fit-saved-library"><h4>Private saved fits</h4>{fitStorageStatus === 'loading' && <p className="source-note">Loading owner fits…</p>}{fitStorageStatus === 'not-signed-in' && <p className="source-note">Sign in as the configured owner when saving a fit. No public fit list is loaded.</p>}{fitStorageError && <p className="unknown-box">{fitStorageError}</p>}{fitStorageStatus === 'ready' && savedFits.length === 0 && <p className="source-note">No private fits saved yet.</p>}{savedFits.map((savedFit) => <div className="fit-saved-row" key={savedFit.id}><div><strong>{savedFit.name}</strong><small>{savedFit.parseStatus} · {new Date(savedFit.updatedAt).toLocaleString()}</small></div><button type="button" className="text-button" onClick={() => { setText(savedFit.rawText); setFit(parseEftFit(savedFit.rawText)); setResolution(null) }}>Load</button><button type="button" className="text-button" onClick={() => void onDelete(savedFit.id)}>Delete</button></div>)}</div></section>
}

function FitResourcePanel({ ship, modules }: { ship: ShipRecord | undefined; modules: FitModule[] }) {
  if (!ship) return <section className="fit-resource-panel" aria-label="Fit resource checker"><h3>Base fit resource checker</h3><p className="source-note">Choose a ship to compare selected module resources against its base SDE capacities.</p></section>

  const validation = validateFitResources(ship, modules)
  const resources = [
    ['CPU', validation.resources.cpu],
    ['Powergrid', validation.resources.powergrid],
    ['Calibration', validation.resources.calibration],
  ] as const
  const overall = validation.status === 'within-limits' ? 'Within base limits' : validation.status === 'exceeded' ? 'Over base limit' : 'Unknown'
  const structure = [
    ['High slots', validation.structure.slots.high],
    ['Medium slots', validation.structure.slots.medium],
    ['Low slots', validation.structure.slots.low],
    ['Rig slots', validation.structure.slots.rig],
    ['Service slots', validation.structure.slots.service],
    ['Subsystem slots', validation.structure.slots.subsystem],
    ['Turret hardpoints', validation.structure.hardpoints.turret],
    ['Launcher hardpoints', validation.structure.hardpoints.launcher],
  ] as const
  const fittingReference = [
    ['High slots', ship.fitting.highSlots],
    ['Medium slots', ship.fitting.mediumSlots],
    ['Low slots', ship.fitting.lowSlots],
    ['Rig slots', ship.fitting.rigSlots],
    ['Turret hardpoints', ship.fitting.turretHardpoints],
    ['Launcher hardpoints', ship.fitting.launcherHardpoints],
    ['Drone bay m³', ship.fitting.droneCapacity],
    ['Drone bandwidth', ship.fitting.droneBandwidth],
  ] as const

  return <section className="fit-resource-panel" aria-label="Fit resource checker"><div className="fit-resource-heading"><div><p className="eyebrow">READ-ONLY SDE PROJECTION</p><h3>Base fit resource checker</h3><p className="source-note">{ship.name} · {ship.faction} · {ship.shipTreeGroup ?? ship.group}</p></div><strong className={`fit-resource-status ${validation.status}`}>{overall}</strong></div><div className="fit-resource-grid">{resources.map(([label, resource]) => <div className={`fit-resource-card ${resource.status}`} key={label}><div><span>{label}</span><strong>{resourceStatusLabel(resource.status)}</strong></div><small>Used {resourceValue(resource.used)} · Capacity {resourceValue(resource.capacity)}</small><small>Remaining {resourceValue(resource.remaining)}</small></div>)}</div><div className="fit-capacity-reference"><h4>Base slot and hardpoint reference</h4><div className="fit-capacity-grid">{fittingReference.map(([label, value]) => <div key={label}><span>{label}</span><strong>{resourceValue(value)}</strong></div>)}</div></div><div className="fit-capacity-reference"><h4>Selected module structure</h4><div className="fit-capacity-grid">{structure.map(([label, check]) => <div key={label}><span>{label}</span><strong>{structureStatusLabel(check.status)}</strong><small>Used {resourceValue(check.used)} · Capacity {resourceValue(check.capacity)}</small></div>)}</div>{validation.structure.unknownModules > 0 && <small>Unknown slot metadata: {validation.structure.unknownModules} selected module{validation.structure.unknownModules === 1 ? '' : 's'}.</small>}</div><p className="source-note">Resource, slot and hardpoint checks use pinned SDE attributes/effects. Ship restrictions, charges, clone limits and full Dogma effects remain unvalidated.</p></section>
}

export function ModuleBrowser({ snapshot }: { snapshot: CharacterSnapshot | null }) {
  const [catalog, setCatalog] = useState<ModuleCatalog | null>(null)
  const [loadError, setLoadError] = useState('')
  const [initialFilters] = useState(() => parseModuleFilterState(window.location.search))
  const [search, setSearch] = useState(initialFilters.search)
  const [group, setGroup] = useState(initialFilters.group)
  const [tech, setTech] = useState(initialFilters.tech)
  const [meta, setMeta] = useState(initialFilters.meta)
  const [cloneGrade, setCloneGrade] = useState(initialFilters.cloneGrade)
  const [onlyUsable, setOnlyUsable] = useState(false)
  const [selectedShipId, setSelectedShipId] = useState('')
  const [selectedModules, setSelectedModules] = useState<FitModule[]>([])
  const [savedFits, setSavedFits] = useState<SavedFit[]>([])
  const [fitStorageStatus, setFitStorageStatus] = useState<'loading' | 'ready' | 'not-signed-in' | 'error'>('loading')
  const [fitStorageError, setFitStorageError] = useState('')

  async function loadSavedFits() {
    setFitStorageStatus('loading')
    setFitStorageError('')
    try {
      const owner = await getSignedInOwner()
      if (!owner) {
        setSavedFits([])
        setFitStorageStatus('not-signed-in')
        return
      }
      const snapshot = await getDocs(collection(ownerFirestore, 'owners', owner.uid, 'fits'))
      const records = snapshot.docs.map((entry) => {
        const record = normalizePersonalFitRecord(entry.data())
        return record ? { ...record, id: entry.id } : null
      }).filter((entry): entry is SavedFit => Boolean(entry)).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
      setSavedFits(records)
      setFitStorageStatus('ready')
    } catch (error) {
      setFitStorageStatus('error')
      setFitStorageError(error instanceof Error ? error.message : 'Private fit list could not be loaded.')
    }
  }

  async function savePersonalFit(fit: EftFit, rawText: string) {
    setFitStorageStatus('loading')
    setFitStorageError('')
    try {
      const owner = await getSignedInOwner() ?? await signInOwner()
      const record = buildPersonalFitRecord({
        name: fit.fittingName || fit.hullName || 'Personal fit',
        rawText,
        parseStatus: fit.status,
        updatedAt: new Date().toISOString(),
      })
      await setDoc(doc(ownerFirestore, 'owners', owner.uid, 'fits', `fit-${crypto.randomUUID()}`), record)
      await loadSavedFits()
    } catch (error) {
      setFitStorageStatus('error')
      setFitStorageError(error instanceof Error ? error.message : 'Private fit could not be saved.')
    }
  }

  async function deletePersonalFit(fitId: string) {
    setFitStorageStatus('loading')
    setFitStorageError('')
    try {
      const owner = await getSignedInOwner()
      if (!owner) throw new Error('Owner sign-in is required to delete a private fit.')
      await deleteDoc(doc(ownerFirestore, 'owners', owner.uid, 'fits', fitId))
      await loadSavedFits()
    } catch (error) {
      setFitStorageStatus('error')
      setFitStorageError(error instanceof Error ? error.message : 'Private fit could not be deleted.')
    }
  }

  useEffect(() => { void loadSavedFits() }, [])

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
    for (const key of ['moduleQ', 'moduleGroup', 'moduleTech', 'moduleMeta', 'moduleClone']) url.searchParams.delete(key)
    for (const [key, value] of serializeModuleFilterState({ search, group, tech, meta, cloneGrade })) url.searchParams.set(key, value)
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  }, [cloneGrade, group, meta, search, tech])

  const groups = useMemo(() => [...new Map((catalog?.modules ?? []).map((module) => [module.groupId, module.group])).entries()].sort((left, right) => left[1].localeCompare(right[1])), [catalog])
  const metaGroups = useMemo(() => [...new Set((catalog?.modules ?? []).map((module) => module.metaGroup).filter((value): value is string => Boolean(value)))].sort((left, right) => left.localeCompare(right)), [catalog])
  const selectedCloneGrade = cloneGrades.find((grade) => String(grade.cloneGradeId) === cloneGrade)
  const visible = useMemo(() => {
    if (!catalog) return []
    return filterModules(catalog.modules, { search, group, tech, meta, cloneGrade: selectedCloneGrade, onlyUsable }, snapshot?.skills, snapshot?.skillsStatus === 'available')
  }, [catalog, group, meta, onlyUsable, search, selectedCloneGrade, snapshot, tech])
  const selectedShip = ships.find((ship) => String(ship.typeId) === selectedShipId)

  function toggleModule(typeId: number) {
    // Fit selection is intentionally local state. It is a public SDE what-if,
    // not private character data and must not enter the URL or Firestore.
    const module = catalog?.modules.find((candidate) => candidate.typeId === typeId)
    if (!module) return
    setSelectedModules((current) => current.some((entry) => entry.typeId === typeId)
      ? current.filter((entry) => entry.typeId !== typeId)
      : [...current, { ...module, quantity: 1 }])
  }

  function applyResolvedFit(shipId: number, fitModules: FitModule[]) {
    setSelectedShipId(String(shipId))
    setSelectedModules(fitModules)
  }

  return <section className="panel module-browser" aria-label="Module browser">
    <div className="section-heading"><div><p className="eyebrow">PUBLIC SDE FITTING DATA</p><h2>Module catalogue</h2></div><span className="source-pill">{catalog?.coverage ?? 'Loading pinned SDE…'}</span></div>
    <p className="source-note">Module fitting status compares direct SDE skill prerequisites with the character’s active ESI levels. CPU, powergrid, calibration, slot and hardpoint checks use pinned SDE records. The account restriction filter is an Alpha skill-ceiling what-if from the pinned SDE; it does not identify this character’s account state. Public module filters are shareable; the character-dependent usability toggle stays local. Ship restrictions, charges, clone rules and full Dogma simulation are not inferred.</p>
    {loadError ? <p className="unknown-box">{loadError}</p> : !catalog ? <p className="source-note">Loading the pinned SDE module catalogue…</p> : <>
      <div className="filter-grid module-filters"><label>Search modules<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Afterburner, railgun, cloak…" /></label><label>Inventory group (SDE)<select value={group} onChange={(event) => setGroup(event.target.value)}><option value="all">All module groups</option>{groups.map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label><label>Technology (SDE)<select value={tech} onChange={(event) => setTech(event.target.value)}><option value="all">All technology levels</option><option value="1">Tech I</option><option value="2">Tech II</option><option value="3">Tech III</option></select></label><label>Meta group (SDE)<select value={meta} onChange={(event) => setMeta(event.target.value)}><option value="all">All meta groups</option>{metaGroups.map((entry) => <option value={entry} key={entry}>{entry}</option>)}</select></label><label>Account restriction (SDE what-if)<select value={cloneGrade} onChange={(event) => setCloneGrade(event.target.value)}><option value="all">No Alpha ceiling</option>{cloneGrades.map((grade) => <option value={grade.cloneGradeId} key={grade.cloneGradeId}>{grade.name}</option>)}</select></label></div>
      <div className="eligibility-row"><label className="disabled-control"><input type="checkbox" checked={onlyUsable} disabled={!snapshot?.skills || snapshot.skillsStatus !== 'available'} onChange={(event) => setOnlyUsable(event.target.checked)} /> Only modules I can use</label><span>{snapshot?.skillsStatus === 'available' ? 'Uses active skill levels from the latest snapshot.' : 'Connect a complete character snapshot to evaluate module prerequisites.'}</span><span>{visible.length} matching modules</span></div>
      <FittingImportPanel modules={catalog.modules} savedFits={savedFits} fitStorageStatus={fitStorageStatus} fitStorageError={fitStorageError} onApply={applyResolvedFit} onSave={savePersonalFit} onDelete={deletePersonalFit} />
      <div className="fit-resource-controls"><label>Fit resource ship<select value={selectedShipId} onChange={(event) => setSelectedShipId(event.target.value)}><option value="">Choose a ship…</option>{ships.map((ship) => <option value={ship.typeId} key={ship.typeId}>{ship.name} · {ship.faction}</option>)}</select></label><span>{selectedModules.reduce((total, module) => total + module.quantity, 0)} module{selectedModules.reduce((total, module) => total + module.quantity, 0) === 1 ? '' : 's'} selected</span><button type="button" className="text-button" onClick={() => setSelectedModules([])} disabled={selectedModules.length === 0}>Clear selected modules</button></div>
      <FitResourcePanel ship={selectedShip} modules={selectedModules} />
      <div className="module-list">{visible.map((module) => { const eligibility = evaluateShipEligibility(module.prerequisites, snapshot?.skills, snapshot?.skillsStatus === 'available'); const selected = selectedModules.some((entry) => entry.typeId === module.typeId); const hardpoint = module.slot == null ? 'Unknown' : module.requiresTurretHardpoint ? 'Turret' : module.requiresLauncherHardpoint ? 'Launcher' : 'None published'; return <article className={'module-card' + (selected ? ' selected' : '')} key={module.typeId}><div className="module-card-heading"><div><h3>{module.name}</h3><span>{module.group} · Tech {module.techLevel == null ? 'Unknown' : module.techLevel} · {module.metaGroup ?? 'Meta unknown'} · SDE {module.typeId}</span></div><strong className={'status ' + eligibility.status}>{moduleStatus(eligibility)}</strong></div><p>{module.description || 'SDE description unavailable.'}</p><div className="module-card-grid"><div><span>CPU usage</span><b>{formatValue(module.fitting.cpuUsage)} tf</b></div><div><span>Powergrid usage</span><b>{formatValue(module.fitting.powergridUsage)} MW</b></div><div><span>Calibration cost</span><b>{formatValue(module.fitting.calibrationCost)}</b></div><div><span>Slot</span><b>{module.slot ?? 'Unknown'}</b></div><div><span>Hardpoint</span><b>{hardpoint}</b></div></div><div className="module-prerequisites"><strong>Direct skill prerequisites</strong>{module.prerequisites.length > 0 ? module.prerequisites.map((requirement) => <span key={`${module.typeId}-${requirement.skillId}`}>{requirement.skillName} {requirement.level}/5</span>) : <span>None published in SDE</span>}{eligibility.status === 'ineligible' && <small>Missing: {eligibility.missing.map((requirement) => `${requirement.skillName} ${requirement.currentLevel}/${requirement.level}`).join(' · ')}</small>}</div><button type="button" className="module-select-button" aria-pressed={selected} onClick={() => toggleModule(module.typeId)}>{selected ? 'Remove from fit' : 'Add to fit'}</button></article> })}{visible.length === 0 && <p className="empty-state">No SDE modules match these filters.</p>}</div>
    </>}
    <footer className="record-footer"><span>Source: CCP Static Data Export {catalog?.sdeRelease ?? 'pinned release'}</span><span>Module fitting status is resource/structure/prerequisite-only, not full fit validity</span></footer>
  </section>
}
