import { StrictMode, useEffect, useMemo, useRef, useState } from 'react'
import { collection, getDocs, getFirestore, limit, orderBy, query } from 'firebase/firestore'
import { createRoot } from 'react-dom/client'
import './firebase'
import { firebaseApp } from './firebase'
import { getSignedInOwner, signInOwner } from './auth'
import { evaluateShipEligibility, type CharacterSkillLevel, type EligibilityResult, type ShipPrerequisite } from './ship-eligibility'
import { selectCharacterId } from '../packages/domain/character-selection.mjs'
import { buildEveManagementUrl, buildEveSyncUrl, parseEveSyncMessage } from '../packages/domain/eve-sync.mjs'
import * as eveSyncDomain from '../packages/domain/eve-sync.mjs'
import { dateValueMillis } from '../packages/domain/date-value.mjs'
import { toggleShipComparisonSelection } from '../packages/domain/ship-comparison.mjs'
import { parseShipComparisonState, serializeShipComparisonState } from '../packages/domain/ship-comparison-state.mjs'
import { projectShipBonus } from '../packages/domain/ship-bonus-projection.mjs'
import { calculateShipMastery, getShipMasteryProgress, type MasteryCertificate, type ShipMastery, type ShipMasteryProgress } from '../packages/domain/ship-mastery.mjs'
import { parseShipFilterState, serializeShipFilterState } from '../packages/domain/ship-filter-state.mjs'
import { buildSkillReadiness } from '../packages/domain/skill-readiness.mjs'
import { allShipTraits, buildSdeBonusRecords, getShipCharacteristicOptions, getShipCharacteristicValue, getShipFilterOptions, shipCharacteristicSpecs, shipHasCharacteristic, shipMatchesFilters } from '../packages/domain/ship-catalog'
import { ModuleBrowser } from './module-browser'
import { SkillsWorkspace } from './skills-workspace'
import { ActivityBrowser } from './activity-browser'
import { ShipTree as EveStyleShipTree } from './ship-tree'
import './styles.css'
import shipCatalog from '../data/generated/ship-catalog.json'
import shipActivityCatalog from '../data/curated/ship-activity-guidance.json'

type View = 'ships' | 'tree' | 'bonuses' | 'activities' | 'characters' | 'skills' | 'fittings'
type SyncState = 'current' | 'stale' | 'unknown'
type ShipBonus = { kind: 'fixed' | 'perLevel' | 'capability'; value?: number; unitId?: number; importance?: number; text: string; sourceText?: string }
type SkillBonus = { skillId: number; skillName: string; bonuses: ShipBonus[] }
type CommunityRoleEvidence = { role: string; sourceId: string; text: string }
type ShipEffect = { effectId: number; isDefault: boolean }
type ShipFitting = { powergridOutput: number | null; cpuOutput: number | null; calibration: number | null; highSlots: number | null; mediumSlots: number | null; lowSlots: number | null; rigSlots: number | null; turretHardpoints: number | null; launcherHardpoints: number | null; droneCapacity: number | null; droneBandwidth: number | null }
type ShipActivityCatalogEntry = { id: string; label: string; career: string }
type ShipActivityRecord = { typeId: number; activityStatus: 'curated' | 'unknown'; activities: Array<{ activityId: string }> }
type DogmaAttributeDefinition = { attributeId: number; displayName: string; unitDisplayName?: string | null }
type Ship = {
  typeId: number
  name: string
  faction: string
  group: string
  techLevel: number | null
  factionId: number | null
  groupId: number
  shipTreeGroup: string | null
  shipTreeGroupId: number | null
  metaGroup: string | null
  metaGroupId: number | null
  marketGroupId: number | null
  prerequisites: ShipPrerequisite[]
  careers: string[]
  activities: string[]
  communityRoles: string[]
  communityRoleEvidence: CommunityRoleEvidence[]
  description: string
  roleBonuses: ShipBonus[]
  miscBonuses: ShipBonus[]
  skillBonuses: SkillBonus[]
  attributes: Record<string, number | undefined>
  effects: ShipEffect[]
  fitting: ShipFitting
}
type SnapshotStatus = 'available' | 'unavailable' | 'denied-scope' | 'error' | 'unknown'
type ScopeStatus = 'granted' | 'not-granted' | 'unknown'
type SyncStatus = 'success' | 'failed'
type SyncResult = 'success' | 'failed'
type PendingSync = { characterId: string; requestId: string; popup: Window; startedAt: number; closedAt?: number; recovering?: boolean }
type DateValue = string | { toDate: () => Date }
type Character = { id: string; name: string; syncedAt?: DateValue; lastSyncAttemptAt?: DateValue; lastSyncStatus?: SyncStatus; skillCount?: number; totalSp?: number; queueCount?: number; queueStatus?: SnapshotStatus; queueScopeStatus?: ScopeStatus; attributesStatus?: SnapshotStatus; attributesScopeStatus?: ScopeStatus }
type CharacterQueueEntry = { queuePosition: number; skillId: number | string; finishedLevel: number; startDate?: DateValue; finishDate?: DateValue; levelEndSp?: number; levelStartSp?: number; trainingStartSp?: number }
type CharacterAttributes = { charisma?: number; intelligence?: number; memory?: number; perception?: number; willpower?: number; bonusRemaps?: number; accruedRemapCooldownDate?: string; lastRemapDate?: string }
type CharacterSnapshot = {
  revision?: number
  syncedAt?: DateValue
  lastSyncAttemptAt?: DateValue
  lastSyncStatus?: SyncStatus
  skillCount?: number
  totalSp?: number
  skillsStatus?: 'available' | 'unavailable' | 'denied-scope' | 'error' | 'unknown'
  skills?: CharacterSkillLevel[]
  queueStatus?: 'available' | 'unavailable' | 'denied-scope' | 'error' | 'unknown'
  queueScopeStatus?: ScopeStatus
  queue?: CharacterQueueEntry[]
  attributesStatus?: 'available' | 'unavailable' | 'denied-scope' | 'error' | 'unknown'
  attributesScopeStatus?: ScopeStatus
  attributes?: CharacterAttributes
}

const ships = shipCatalog.ships as Ship[]
const activityCatalogEntries = shipActivityCatalog.activities as ShipActivityCatalogEntry[]
const activityCatalogById = new Map(activityCatalogEntries.map((entry) => [entry.id, entry]))
const shipActivityByTypeId = new Map((shipActivityCatalog.ships as ShipActivityRecord[]).map((entry) => [entry.typeId, entry]))
const curatedActivityShipCount = [...shipActivityByTypeId.values()].filter((entry) => entry.activityStatus === 'curated').length
const OWNER_UID = import.meta.env.VITE_OWNER_UID as string
const EVE_SYNC_URL = import.meta.env.VITE_EVE_SYNC_URL as string | undefined
const EVE_SYNC_MESSAGE_ORIGINS = new Set(['https://script.google.com', 'https://script.googleusercontent.com'])
const MAX_SYNC_AGE_MS = 24 * 60 * 60 * 1000
const SYNC_RESULT_GRACE_MS = 1500
const SYNC_RESULT_CLOCK_SKEW_MS = 5000
// The JS domain module is intentionally framework-free and is not included in
// the app TypeScript project, so keep the narrow boundary type explicit here.
const recoverClosedSyncResult = (eveSyncDomain as unknown as { recoverClosedSyncResult: (status?: string, attemptMillis?: number, startedMillis?: number) => SyncResult | null }).recoverClosedSyncResult
const careerLabels = ['Explorer', 'Industrialist', 'Enforcer', 'Soldier of Fortune']
const communityRoleSource = shipCatalog.communityRoleSource

const sdeBonusRecords = buildSdeBonusRecords(ships)
const characteristicOptions = getShipCharacteristicOptions(ships)
const shipsByName = new Map(ships.map((ship) => [ship.name, ship]))
const shipMasteries = new Map((shipCatalog.masteries as ShipMastery[]).map((mastery) => [mastery.typeId, mastery]))
const masteryCertificates = shipCatalog.certificates as MasteryCertificate[]
const dogmaAttributeDefinitions = new Map((shipCatalog.dogmaAttributes as DogmaAttributeDefinition[]).map((attribute) => [String(attribute.attributeId), attribute]))
const fittingFields: Array<{ key: keyof ShipFitting; label: string }> = [
  { key: 'powergridOutput', label: 'Powergrid Output' },
  { key: 'cpuOutput', label: 'CPU Output' },
  { key: 'calibration', label: 'Calibration' },
  { key: 'highSlots', label: 'High Slots' },
  { key: 'mediumSlots', label: 'Medium Slots' },
  { key: 'lowSlots', label: 'Low Slots' },
  { key: 'rigSlots', label: 'Rig Slots' },
  { key: 'turretHardpoints', label: 'Turret Hardpoints' },
  { key: 'launcherHardpoints', label: 'Launcher Hardpoints' },
  { key: 'droneCapacity', label: 'Drone Capacity' },
  { key: 'droneBandwidth', label: 'Drone Bandwidth' },
]

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, '')
}

function formatBonusValue(value: number, unitId?: number): string {
  if (unitId === 1) return `${formatNumber(value)} m`
  if (unitId === 104) return `${formatNumber(value)}x`
  if (unitId === 105) return `${formatNumber(value)}%`
  if (unitId === 139) return `+${formatNumber(value)}`
  return formatNumber(value)
}

function formatTrait(trait: ShipBonus, multiplier = 1): string {
  if (trait.value == null) return trait.text
  return `${formatBonusValue(trait.value * multiplier, trait.unitId)} ${trait.text}`
}

function formatProjectedBonus(trait: ShipBonus, level?: number | null): string {
  const projection = projectShipBonus(trait, level)
  if (projection.status === 'unsupported') return trait.text
  if (projection.currentValue == null) return 'Unknown'
  return `${formatBonusValue(projection.currentValue, trait.unitId)} ${trait.text}`
}

function formatSdeValue(value: number | null | undefined, unit?: string | null): string {
  if (value == null) return 'Unknown'
  return unit ? `${formatNumber(value)} ${unit}` : formatNumber(value)
}

function formatTechLevel(level: number | null): string {
  return level === 1 ? 'I' : level === 2 ? 'II' : level === 3 ? 'III' : 'Unknown'
}

function curatedActivityLabels(ship: Ship): string[] {
  const record = shipActivityByTypeId.get(ship.typeId)
  const labels = record?.activities.map((activity) => activityCatalogById.get(activity.activityId)?.label).filter((label): label is string => Boolean(label)) ?? []
  return [...new Set(labels)]
}

function curatedCareerLabels(ship: Ship): string[] {
  const record = shipActivityByTypeId.get(ship.typeId)
  const activityCareers = record?.activities.map((activity) => activityCatalogById.get(activity.activityId)?.career).filter((career): career is string => Boolean(career)) ?? []
  return [...new Set(activityCareers)]
}

function getSyncState(syncedAt?: DateValue, now = Date.now()): SyncState {
  if (!syncedAt) return 'unknown'
  const timestamp = dateValueMillis(syncedAt)
  if (!Number.isFinite(timestamp) || timestamp > now) return 'unknown'
  return now - timestamp > MAX_SYNC_AGE_MS ? 'stale' : 'current'
}

function syncStateLabel(state: SyncState): string {
  return state === 'current' ? 'Current snapshot' : state === 'stale' ? 'Stale snapshot' : 'Snapshot freshness unknown'
}

function syncStateDescription(state: SyncState): string {
  return state === 'current' ? 'Showing the latest successful owner snapshot.' : state === 'stale' ? 'Showing the last successful snapshot. The sync is older than 24 hours.' : 'Snapshot freshness is unknown. No new character data is inferred.'
}

function formatDate(value?: DateValue): string {
  if (!value) return 'Unknown'
  const timestamp = dateValueMillis(value)
  if (!Number.isFinite(timestamp)) return 'Unknown'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp)
}

function formatRemainingMillis(value: number | null): string {
  if (value == null) return 'ETA unknown'
  if (value <= 0) return 'Due or complete'
  const minutes = Math.floor(value / 60000)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const rest = minutes % 60
  return `${days > 0 ? `${days}d ` : ''}${hours > 0 ? `${hours}h ` : ''}${rest}m remaining`
}

function statusLabel(status?: SnapshotStatus): string {
  return status === 'available' ? 'Available' : status === 'unavailable' ? 'Unavailable' : status === 'denied-scope' ? 'Denied scope' : status === 'error' ? 'Sync error' : 'Unknown'
}

function queueStatusLabel(status?: SnapshotStatus, count?: number): string {
  if (status !== 'available' || count == null) return statusLabel(status)
  return `Available · ${count} ${count === 1 ? 'entry' : 'entries'}`
}

function syncCapabilityDescription(kind: 'queue' | 'attributes', status?: SnapshotStatus): string {
  if (status === 'available') return kind === 'queue' ? 'Read-only ESI training entries in this snapshot' : 'Read-only ESI attributes in this snapshot'
  if (status === 'denied-scope') return 'The required ESI scope is not granted'
  if (status === 'unavailable') return 'ESI returned no data for this capability'
  if (status === 'error') return 'The ESI request failed during sync'
  return 'No ESI result has been recorded yet'
}

function scopeStatusLabel(status?: ScopeStatus): string {
  return status === 'granted' ? 'Granted' : status === 'not-granted' ? 'Not granted' : 'Unknown'
}

function formatSkillLevel(level?: number | null): string {
  return level == null ? 'Unknown' : `${level}/5`
}

function formatSkillPoints(value?: number): string {
  return value == null ? 'Unknown' : value.toLocaleString()
}

function getSkillLevels(snapshot: CharacterSnapshot | null, skillId: number): { active?: number; trained?: number } {
  if (!snapshot?.skills) return {}
  const skill = snapshot.skills.find((entry) => Number(entry.skillId) === skillId)
  if (!skill) return snapshot.skillsStatus === 'available' ? { active: 0, trained: 0 } : {}
  return { active: skill.activeLevel, trained: skill.trainedLevel }
}

function getFlightRequirementState(requirement: ShipPrerequisite, snapshot: CharacterSnapshot | null): 'met' | 'missing' | 'unknown' {
  const active = getSkillLevels(snapshot, requirement.skillId).active
  if (snapshot?.skillsStatus !== 'available' || active == null) return 'unknown'
  return active >= requirement.level ? 'met' : 'missing'
}

function SkillProgress({ mastery }: { mastery?: number }) {
  if (mastery == null) return <p className="skill-progress-note">Ship mastery progress: unknown</p>
  return <div className="skill-progress"><div className="skill-progress-label"><span>Ship mastery progress</span><b>{mastery}/5</b></div><div className="skill-progress-track"><span style={{ width: `${mastery * 20}%` }} /></div><div className="skill-level-scale"><span>I</span><span>II</span><span>III</span><span>IV</span><span>V</span></div></div>
}

function masteryRoman(level: number): string {
  return ['', 'I', 'II', 'III', 'IV', 'V'][level] ?? '?'
}

function masteryStateLabel(state: ShipMasteryProgress['state']): string {
  return state === 'met' ? 'Complete' : state === 'missing' ? 'Requirements left' : 'Unknown'
}

function masterySkillStatus(skill: ShipMasteryProgress['certificates'][number]['skills'][number]): string {
  if (skill.injected === false) return skill.requiredLevel === 0 ? 'Skill book not injected · no level required' : 'Skill book not injected'
  if (skill.state === 'unknown') return 'Skill data unavailable'
  if (skill.requiredLevel === 0) return 'No level required'
  if (skill.state === 'met') return 'Requirement met'
  const current = skill.activeLevel ?? 0
  const missing = Math.max(0, skill.requiredLevel - current)
  return `Missing ${missing} level${missing === 1 ? '' : 's'}`
}

function ShipMasteryRequirements({ ship, snapshot }: { ship: Ship; snapshot: CharacterSnapshot | null }) {
  const hasSkills = snapshot?.skillsStatus === 'available'
  const progress = getShipMasteryProgress(shipMasteries.get(ship.typeId), masteryCertificates, snapshot?.skills, hasSkills)
  const highestComplete = [...progress].reverse().find((level) => level.state === 'met')?.level
  const [selectedLevel, setSelectedLevel] = useState<number | null>(null)
  const selected = progress.find((level) => level.level === (selectedLevel ?? highestComplete ?? 1)) ?? progress[0]

  if (progress.length === 0) return <section className="detail-section"><h3>Ship mastery requirements</h3><p className="detail-muted">No official mastery certificate data is present for this hull.</p></section>

  return <section className="detail-section mastery-detail">
    <div className="section-heading"><div><h3>Ship mastery requirements</h3><p className="detail-muted">Official SDE certificates, shown by mastery level.</p></div><span className="source-pill">{highestComplete ? `Highest complete: ${masteryRoman(highestComplete)}` : hasSkills ? 'No complete level' : 'Connect character'}</span></div>
    <p className="detail-muted">Each level is checked independently. Active skill levels determine completion; trained levels show your actual training progress. A missing skill book can be visible without blocking a certificate when that grade requires level 0.</p>
    <div className="mastery-level-tabs" aria-label="Ship mastery levels">{progress.map((level) => <button type="button" key={level.level} className={`mastery-level-tab ${level.state}`} aria-pressed={selected?.level === level.level} onClick={() => setSelectedLevel(level.level)}><strong>Mastery {masteryRoman(level.level)}</strong><span>{masteryStateLabel(level.state)}</span></button>)}</div>
    {selected && <div className="mastery-selected-level"><div className="section-heading"><h4>Mastery {masteryRoman(selected.level)} · {selected.grade}</h4><span className={'status ' + selected.state}>{masteryStateLabel(selected.state)}</span></div><div className="mastery-certificate-list">{selected.certificates.map((certificate) => <section className="mastery-certificate" key={certificate.certificateId}><div className="mastery-certificate-heading"><strong>{certificate.certificateName ?? `Certificate ${certificate.certificateId}`}</strong><span>{masteryStateLabel(certificate.state)}</span></div><div className="mastery-skill-list">{certificate.skills.map((skill) => <div className={'mastery-skill-row ' + skill.state} key={`${certificate.certificateId}-${skill.skillId}`}><div><strong>{skill.skillName ?? `SDE skill ${skill.skillId}`}</strong><small>Trained {formatSkillLevel(skill.trainedLevel)} · Active {formatSkillLevel(skill.activeLevel)}</small></div><span>Required {skill.requiredLevel}/5 · {masterySkillStatus(skill)}</span></div>)}</div></section>)}</div></div>}
  </section>
}

function syncResultFromSearch(search: string): SyncResult | null {
  const result = new URLSearchParams(search).get('sync')
  return result === 'success' || result === 'failed' ? result : null
}

function installSyncPopupRelay(syncWindow: Window, syncUrl: string, requestId: string, characterId: string): void {
  // Apps Script HTML Service runs inside a sandboxed iframe. Keep the popup's
  // top-level document on the Firebase origin so that it can relay the nested
  // Apps Script message to the main app and close itself safely.
  const popupDocument = syncWindow.document
  popupDocument.open()
  popupDocument.write('<!doctype html><html><head><title>EVE Career Manager</title></head><body><p>Syncing EVE data…</p></body></html>')
  popupDocument.close()
  syncWindow.addEventListener('message', (event: MessageEvent<unknown>) => {
    if (!EVE_SYNC_MESSAGE_ORIGINS.has(event.origin)) return
    const message = parseEveSyncMessage(event.data)
    if (!message || message.requestId !== requestId || message.characterId !== characterId) return
    if (syncWindow.opener && !syncWindow.opener.closed) syncWindow.opener.postMessage(message, window.location.origin)
    syncWindow.close()
  })
  const frame = popupDocument.createElement('iframe')
  frame.title = 'Private EVE sync'
  frame.src = syncUrl
  frame.style.cssText = 'border:0;width:100%;height:100%;position:fixed;inset:0;'
  popupDocument.body.replaceChildren(frame)
}

function isForwardedSyncMessageOrigin(origin: string): boolean {
  // The popup relay forwards the Apps Script result from the Firebase-origin
  // top-level window, so the opener sees the app origin, not Apps Script.
  return EVE_SYNC_MESSAGE_ORIGINS.has(origin) || origin === window.location.origin
}

function CharacterSyncModal({ characters, characterId, snapshot, loading, syncing, syncPending, syncResult, onConnect, onSync, onManage, onSelect, onClose }: { characters: Character[]; characterId: string; snapshot: CharacterSnapshot | null; loading: boolean; syncing: boolean; syncPending: boolean; syncResult: SyncResult | null; onConnect: () => void; onSync: () => void; onManage: () => void; onSelect: (characterId: string) => void; onClose: () => void }) {
  const character = characters.find((entry) => entry.id === characterId)
  const syncState = getSyncState(snapshot?.syncedAt ?? character?.syncedAt)
  const syncStatus = character?.lastSyncStatus ?? snapshot?.lastSyncStatus
  const queueStatus = snapshot?.queueStatus ?? character?.queueStatus
  const attributesStatus = snapshot?.attributesStatus ?? character?.attributesStatus
  const queueCount = snapshot?.queue?.length ?? character?.queueCount
  return <div className="modal-backdrop">
    <section className="character-modal" role="dialog" aria-modal="true" aria-labelledby="character-modal-title">
      <div className="modal-heading"><div><p className="eyebrow">OWNER-ONLY EVE DATA</p><h2 id="character-modal-title">Character sync</h2></div><button className="modal-close" type="button" aria-label="Close character sync" onClick={onClose}>×</button></div>
      {syncResult && <div className={'sync-result ' + syncResult} role="status"><strong>{syncResult === 'success' ? 'EVE sync completed' : 'EVE sync failed'}</strong><span>{syncResult === 'success' ? 'The latest owner snapshot is loading below.' : 'The last successful snapshot was preserved. Check the Apps Script execution log for details.'}</span></div>}
      {syncPending && <div className="sync-result pending" role="status"><strong>EVE sync is running</strong><span>Google and EVE access are being handled in a temporary secure window. It will close when finished; this modal will refresh the snapshot.</span></div>}
      {characters.length > 0 ? <label>Active character<select value={characterId} onChange={(event) => onSelect(event.target.value)}>{characters.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label> : <><p className="unknown-box">Sign in with the owner Google account to load your EVE characters.</p><button className="character-action" type="button" onClick={onConnect} disabled={syncing}>{connectingLabel(syncing)}</button></>}
      {character && <><div className="modal-character-summary"><div><span>Character</span><strong>{character.name}</strong></div><div><span>Snapshot</span><strong>{syncStatus === 'failed' ? 'Sync failed' : syncStateLabel(syncState)}</strong></div><div><span>Last sync</span><strong>{formatDate(snapshot?.syncedAt ?? character.syncedAt)}</strong></div><div><span>Skills</span><strong>{character.skillCount ?? 'Unknown'} · {character.totalSp == null ? 'SP unknown' : `${character.totalSp.toLocaleString()} SP`}</strong></div><div><span>Training queue (ESI)</span><strong>{queueStatusLabel(queueStatus, queueCount)}</strong><small>{syncCapabilityDescription('queue', queueStatus)}</small></div><div><span>Attributes (ESI)</span><strong>{statusLabel(attributesStatus)}</strong><small>{syncCapabilityDescription('attributes', attributesStatus)}</small></div></div><p className="source-note modal-source-note">Queue and attributes are read-only ESI data. Open the Characters page for the queue entries, finish estimates, and current attribute values.</p></>}
      {loading && <p className="source-note">Loading the latest owner-only snapshot…</p>}
      <div className="modal-actions"><button className="character-action" type="button" onClick={onSync} disabled={!character || syncing || syncPending}>{syncing ? 'Preparing secure sync…' : syncPending ? 'Sync running…' : 'Sync EVE data'}</button><button className="character-action secondary" type="button" onClick={onManage}>Manage EVE authorization</button></div>
      <p className="source-note">Sync uses a temporary private Apps Script window for Google and EVE access, then closes it and returns the result here. EVE credentials remain server-side.</p>
    </section>
  </div>
}

function connectingLabel(syncing: boolean): string {
  return syncing ? 'Connecting…' : 'Sign in with Google'
}

function CharacterPanel({ characters, characterId, snapshot, loading, onSelect }: { characters: Character[]; characterId: string; snapshot: CharacterSnapshot | null; loading: boolean; onSelect: (characterId: string) => void }) {
  const character = characters.find((entry) => entry.id === characterId)
  if (!character) return <section className="panel character-panel" aria-label="Characters"><div className="section-heading"><div><p className="eyebrow">PRIVATE CHARACTER SNAPSHOT</p><h2>Characters</h2></div><span className="source-pill">Owner only</span></div><p className="unknown-box">No character is connected. Open the character control in the header to sign in and load the private Firestore snapshot; EVE tokens remain in Apps Script.</p></section>

  const skillsStatus = snapshot?.skillsStatus ?? 'unknown'
  const queueStatus = snapshot?.queueStatus ?? character.queueStatus ?? 'unknown'
  const queueScopeStatus = snapshot?.queueScopeStatus ?? character.queueScopeStatus ?? 'unknown'
  const attributesStatus = snapshot?.attributesStatus ?? character.attributesStatus ?? 'unknown'
  const attributesScopeStatus = snapshot?.attributesScopeStatus ?? character.attributesScopeStatus ?? 'unknown'
  const attributes: Array<{ key: keyof CharacterAttributes; label: string }> = [
    { key: 'perception', label: 'Perception' },
    { key: 'willpower', label: 'Willpower' },
    { key: 'intelligence', label: 'Intelligence' },
    { key: 'memory', label: 'Memory' },
    { key: 'charisma', label: 'Charisma' },
  ]
  const syncState = getSyncState(snapshot?.syncedAt ?? character.syncedAt)
  const syncStatus = character.lastSyncStatus ?? snapshot?.lastSyncStatus
  const lastSyncAttemptAt = character.lastSyncAttemptAt ?? snapshot?.lastSyncAttemptAt
  return <section className="panel character-panel" aria-label="Characters">
    <div className="section-heading"><div><p className="eyebrow">PRIVATE CHARACTER SNAPSHOT</p><h2>Characters</h2></div><span className="source-pill">Owner only · read-only ESI</span></div>
    <div className="character-toolbar"><label>Active character<select value={characterId} onChange={(event) => onSelect(event.target.value)}>{characters.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label></div>
    <p className="source-note">Use the character control in the header to sync EVE data or manage authorization. Revoking removes the EVE token and local cache state but does not delete Firestore history.</p>
    <div className="character-summary"><div><span>Character</span><strong>{character.name}</strong></div><div><span>Total SP</span><strong>{character.totalSp == null ? 'Unknown' : character.totalSp.toLocaleString()}</strong></div><div><span>Skills</span><strong>{character.skillCount ?? 'Unknown'}</strong></div><div><span>Snapshot</span><strong>{formatDate(snapshot?.syncedAt ?? character.syncedAt)}</strong></div></div>
    <div className={'sync-freshness ' + (syncStatus === 'failed' ? 'failed' : syncState)} role="status"><strong>{syncStatus === 'failed' ? 'Sync failed' : syncStateLabel(syncState)}</strong><span>{syncStatus === 'failed' ? `Showing the last successful snapshot. Last attempt: ${formatDate(lastSyncAttemptAt)}.` : syncStateDescription(syncState)}</span></div>
    {loading && <p className="source-note">Loading the latest owner-only snapshot…</p>}
    <div className="status-grid"><div><span>Skills</span><strong className={'snapshot-status ' + skillsStatus}>{statusLabel(skillsStatus)}</strong></div><div><span>Attributes</span><strong className={'snapshot-status ' + attributesStatus}>{statusLabel(attributesStatus)}</strong><small>Scope: {scopeStatusLabel(attributesScopeStatus)}</small></div><div><span>Skill queue</span><strong className={'snapshot-status ' + queueStatus}>{statusLabel(queueStatus)}</strong><small>Scope: {scopeStatusLabel(queueScopeStatus)}</small></div></div>
    <SkillsWorkspace character={character} snapshot={snapshot} />
    <section className="character-section"><div className="section-heading"><h3>Character attributes</h3><span className="source-pill">ESI snapshot</span></div>{attributesStatus === 'available' && snapshot?.attributes ? <div className="attribute-grid character-attributes">{attributes.map((attribute) => <div className="attribute-row" key={attribute.key}><span>{attribute.label}</span><strong>{snapshot.attributes?.[attribute.key] ?? 'Unknown'}</strong></div>)}</div> : <p className="unknown-box">Attributes are {statusLabel(attributesStatus).toLowerCase()}. No value is substituted for missing ESI data.</p>}</section>
  </section>
}

function matchesCharacteristicSelection(ship: Ship, selected: string[], mode: 'and' | 'or'): boolean {
  if (selected.length === 0) return true
  const matches = selected.map((characteristic) => shipHasCharacteristic(ship, characteristic))
  return mode === 'or' ? matches.some(Boolean) : matches.every(Boolean)
}

function matchesBonusCharacteristicSelection(shipsForBonus: Ship[], selected: string[], mode: 'and' | 'or'): boolean {
  if (selected.length === 0) return true
  const matches = selected.map((characteristic) => shipsForBonus.some((ship) => shipHasCharacteristic(ship, characteristic)))
  return mode === 'or' ? matches.some(Boolean) : matches.every(Boolean)
}

function CharacteristicFilter({ selected, mode, onAdd, onRemove, onModeChange }: { selected: string[]; mode: 'and' | 'or'; onAdd: (characteristic: string) => void; onRemove: (characteristic: string) => void; onModeChange: (mode: 'and' | 'or') => void }) {
  const groups = [...new Set(characteristicOptions.map((entry) => entry.group))]
  const optionById = new Map(characteristicOptions.map((entry) => [entry.id, entry]))
  return <div className="characteristic-filter"><span className="characteristic-filter-label">Ship characteristics (SDE)</span><div className="characteristic-filter-controls"><select aria-label="Add ship characteristic" value="" onChange={(event) => { if (event.target.value) onAdd(event.target.value) }}><option value="">Add a characteristic…</option>{groups.map((group) => <optgroup label={group} key={group}>{characteristicOptions.filter((entry) => entry.group === group).map((entry) => <option value={entry.id} key={entry.id} disabled={selected.includes(entry.id)}>{entry.name} ({entry.count})</option>)}</optgroup>)}</select><select aria-label="Ship characteristic match mode" value={mode} disabled={selected.length < 2} onChange={(event) => onModeChange(event.target.value as 'and' | 'or')}><option value="and">All selected (AND)</option><option value="or">Any selected (OR)</option></select></div>{selected.length > 0 ? <div className="filter-chips">{selected.map((characteristic) => { const option = optionById.get(characteristic); return <button className="filter-chip" type="button" key={characteristic} onClick={() => onRemove(characteristic)} aria-label={`Remove ${option?.name ?? characteristic} characteristic`}>{option?.name ?? characteristic} ×</button> })}</div> : <small className="characteristic-filter-note">Matches exact positive SDE attributes or the SDE-derived base fitting projection.</small>}</div>
}

function BonusEncyclopedia() {
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState('all')
  const [treeGroup, setTreeGroup] = useState('all')
  const [group, setGroup] = useState('all')
  const [tech, setTech] = useState('all')
  const [faction, setFaction] = useState('all')
  const [characteristics, setCharacteristics] = useState<string[]>([])
  const [characteristicMode, setCharacteristicMode] = useState<'and' | 'or'>('and')
  const normalizedSearch = search.trim().toLowerCase()
  const { groups: groupOptions, treeGroups: treeGroupOptions, factions: factionOptions } = getShipFilterOptions(ships)
  const visible = sdeBonusRecords.filter((entry) => {
    if (kind !== 'all' && entry.kind !== kind) return false
    if (normalizedSearch && ![entry.text, entry.ships.join(' '), entry.skills.join(' ')].join(' ').toLowerCase().includes(normalizedSearch)) return false
    const entryShips = entry.ships.map((shipName) => shipsByName.get(shipName)).filter((ship): ship is Ship => Boolean(ship))
    // A bonus record can belong to several hulls; a ship-type filter matches
    // when at least one SDE-linked hull satisfies every selected dimension.
    if (!entryShips.some((ship) => shipMatchesFilters(ship, { treeGroup, group, tech, faction }))) return false
    return matchesBonusCharacteristicSelection(entryShips, characteristics, characteristicMode)
  })
  const kindLabels: Record<string, string> = { fixed: 'Fixed role bonuses', perLevel: 'Skill-dependent bonuses', capability: 'Capabilities' }
  const groups = ['fixed', 'perLevel', 'capability'].map((entry) => ({ name: kindLabels[entry], entries: visible.filter((bonus) => bonus.kind === entry) })).filter((group) => group.entries.length > 0)
  const hasFilters = Boolean(search.trim() || kind !== 'all' || treeGroup !== 'all' || group !== 'all' || tech !== 'all' || faction !== 'all' || characteristics.length > 0)
  const resetFilters = () => { setSearch(''); setKind('all'); setTreeGroup('all'); setGroup('all'); setTech('all'); setFaction('all'); setCharacteristics([]); setCharacteristicMode('and') }

  return <section className="panel encyclopedia" aria-label="Ship bonus encyclopedia">
    <div className="section-heading"><div><p className="eyebrow">OFFICIAL STATIC DATA</p><h2>Ship bonus encyclopedia</h2></div><span className="source-pill">CCP SDE · typeBonus</span></div>
    <p className="source-note">Every row below is built from a normalized CCP SDE <code>typeBonus</code> record. The page shows the published trait text, value, skill context, and ships carrying that record; it does not add functional categories or inferred explanations.</p>
    <div className="toolbar two-columns"><label>Search SDE bonuses<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Probe strength, Salvager duration, Heron…" /></label><label>Bonus type (SDE)<select value={kind} onChange={(event) => setKind(event.target.value)}><option value="all">All bonus types</option><option value="fixed">Fixed role bonuses</option><option value="perLevel">Skill-dependent bonuses</option><option value="capability">Capabilities</option></select></label></div>
    <div className="filter-grid"><label>Ship Tree class (SDE)<select value={treeGroup} onChange={(event) => setTreeGroup(event.target.value)}><option value="all">All Ship Tree classes</option>{treeGroupOptions.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label><label>Inventory group (SDE)<select value={group} onChange={(event) => setGroup(event.target.value)}><option value="all">All inventory groups</option>{groupOptions.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label><label>Technology (SDE)<select value={tech} onChange={(event) => setTech(event.target.value)}><option value="all">All technology levels</option><option value="1">Tech I</option><option value="2">Tech II</option><option value="3">Tech III</option></select></label><label>Faction (SDE)<select value={faction} onChange={(event) => setFaction(event.target.value)}><option value="all">All factions</option>{factionOptions.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label></div>
    <CharacteristicFilter selected={characteristics} mode={characteristicMode} onAdd={(characteristic) => setCharacteristics((current) => [...current, characteristic])} onRemove={(characteristic) => setCharacteristics((current) => current.filter((entry) => entry !== characteristic))} onModeChange={setCharacteristicMode} />
    <div className="bonus-filter-actions"><span>Showing {visible.length} of {sdeBonusRecords.length} distinct SDE bonus records</span>{hasFilters && <button className="text-button" type="button" onClick={resetFilters}>Reset bonus filters</button>}</div>
    {groups.map((group) => <section className="bonus-group" key={group.name}><h3>{group.name}</h3><div className="table-wrap"><table><thead><tr><th>SDE trait</th><th>Skill context</th><th>Ships</th></tr></thead><tbody>{group.entries.map((entry) => <tr key={`${entry.kind}-${entry.value ?? ''}-${entry.unitId ?? ''}-${entry.text}`}><td><strong>{formatTrait(entry)}</strong><small>Normalized from CCP SDE typeBonus</small></td><td>{entry.skills.length > 0 ? entry.skills.join(', ') : 'Fixed hull role or capability'}</td><td>{entry.ships.join(', ')}</td></tr>)}</tbody></table></div></section>)}
    {visible.length === 0 && <p className="empty-state">No SDE bonus records match this search.</p>}
  </section>
}

function comparisonEligibilityLabel(eligibility: EligibilityResult): string {
  if (eligibility.status === 'eligible') return 'Can fly'
  if (eligibility.status === 'ineligible') return `Missing ${eligibility.missing.length} skill${eligibility.missing.length === 1 ? '' : 's'}`
  return 'Unknown — snapshot unavailable'
}

function comparisonSkillBonusText(ship: Ship, snapshot: CharacterSnapshot | null): string {
  if (ship.skillBonuses.length === 0) return 'No skill-dependent SDE bonuses'
  return ship.skillBonuses.flatMap((skill) => skill.bonuses.map((bonus) => {
    const active = getSkillLevels(snapshot, skill.skillId).active
    const current = `current ${formatProjectedBonus(bonus, active)}`
    return `${skill.skillName}: ${current}; maximum V ${formatProjectedBonus(bonus, 5)}`
  })).join(' · ')
}

function comparisonFixedBonusText(ship: Ship): string {
  const bonuses = [...ship.roleBonuses, ...ship.miscBonuses]
  return bonuses.length > 0 ? bonuses.map((bonus) => formatTrait(bonus)).join(' · ') : 'No fixed role or capability records'
}

function ShipComparison({ ships: selectedShips, snapshot, onToggle }: { ships: Ship[]; snapshot: CharacterSnapshot | null; onToggle: (shipId: number) => void }) {
  const rows: Array<{ label: string; values: string[] }> = [
    { label: 'Eligibility', values: selectedShips.map((ship) => comparisonEligibilityLabel(evaluateShipEligibility(ship.prerequisites, snapshot?.skills, snapshot?.skillsStatus === 'available'))) },
    { label: 'Faction', values: selectedShips.map((ship) => ship.faction) },
    { label: 'Ship Tree / inventory group', values: selectedShips.map((ship) => `${ship.shipTreeGroup ?? 'Not assigned'} / ${ship.group}`) },
    { label: 'Technology', values: selectedShips.map((ship) => `Tech ${formatTechLevel(ship.techLevel)}`) },
    { label: 'Intended activities', values: selectedShips.map((ship) => ship.activities.length > 0 ? ship.activities.join(' · ') : 'No curated activity mapping') },
    { label: 'Community role evidence', values: selectedShips.map((ship) => ship.communityRoles.length > 0 ? ship.communityRoles.join(' · ') : 'No community role evidence') },
  ]

  // These rows stay source-bound: null SDE values remain Unknown instead of
  // being converted into zero or a simulated fitted value.
  shipCharacteristicSpecs.filter((spec) => spec.attributeId).forEach((spec) => {
    const definition = dogmaAttributeDefinitions.get(spec.attributeId!)
    rows.push({ label: definition?.displayName ?? spec.label, values: selectedShips.map((ship) => formatSdeValue(getShipCharacteristicValue(ship, spec.id), definition?.unitDisplayName)) })
  })
  fittingFields.forEach((field) => rows.push({ label: field.label, values: selectedShips.map((ship) => formatSdeValue(ship.fitting[field.key])) }))
  rows.push({ label: 'Skill-dependent bonuses', values: selectedShips.map((ship) => comparisonSkillBonusText(ship, snapshot)) })
  rows.push({ label: 'Fixed role bonuses / capabilities', values: selectedShips.map(comparisonFixedBonusText) })

  return <section className="ship-comparison" aria-label="Ship comparison"><div className="section-heading"><div><p className="eyebrow">READ-ONLY SDE COMPARISON</p><h3>Ship comparison</h3></div><span className="source-pill">{selectedShips.length} of 4 selected</span></div><p className="source-note">Base values and exact SDE trait text are compared side by side. Current skill-dependent values use active ESI levels; maximum V is a separate projection. Unsupported fitted, clone and market values stay out of this view. Shareable comparison links include public SDE hull IDs only; character data remains private.</p><div className="comparison-table-wrap"><table className="comparison-table"><thead><tr><th scope="col">Metric</th>{selectedShips.map((ship) => <th scope="col" key={ship.typeId}><div className="comparison-ship-heading"><strong>{ship.name}</strong><button type="button" className="text-button" onClick={() => onToggle(ship.typeId)}>Remove</button></div></th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row.label}><th scope="row">{row.label}</th>{row.values.map((value, index) => <td key={selectedShips[index].typeId}>{value}</td>)}</tr>)}</tbody></table></div></section>
}

function ShipCard({ ship, eligibility, onOpen, isCompared, compareDisabled, onToggleCompare }: { ship: Ship; eligibility: EligibilityResult; onOpen: () => void; isCompared: boolean; compareDisabled: boolean; onToggleCompare: () => void }) {
  const traits = allShipTraits(ship)
  const activities = curatedActivityLabels(ship)
  const careers = curatedCareerLabels(ship)
  const eligibilityLabel = eligibility.status === 'eligible' ? 'Can fly' : eligibility.status === 'ineligible' ? `Missing ${eligibility.missing.length} skill${eligibility.missing.length === 1 ? '' : 's'}` : 'Eligibility unknown'
  return <article className="ship-card"><div className="ship-card-main"><div className="ship-mark" aria-hidden="true">{ship.name.slice(0, 1)}</div><div className="ship-card-copy"><div className="ship-card-title"><h3>{ship.name}</h3><span className={`status ${eligibility.status}`}>{eligibilityLabel}</span></div><p>{ship.faction} · {ship.shipTreeGroup ?? ship.group} · Tech {formatTechLevel(ship.techLevel)}</p><div className="trait-chips">{traits.length > 0 ? traits.slice(0, 4).map((trait, index) => <span key={`${trait.kind}-${trait.text}-${index}`}>{formatTrait(trait)}</span>) : <span>No SDE trait records</span>}</div></div></div><div className="ship-card-meta"><div><strong>Intended activities</strong><span>{activities.length > 0 ? activities.join(' · ') : 'No curated activity mapping'}</span></div><div><strong>Career association</strong><span>{careers.length > 0 ? careers.join(' · ') : 'No curated career mapping'}</span></div><div><strong>Community role evidence</strong><span>{ship.communityRoles.length > 0 ? ship.communityRoles.join(' · ') : 'No community role evidence'}</span></div></div><div className="ship-card-actions"><span className="source-label">Exact SDE typeBonus text · career labels and wiki role evidence remain separate</span><div className="ship-card-action-buttons"><button type="button" className={isCompared ? 'compare-button selected' : 'compare-button'} aria-pressed={isCompared} disabled={compareDisabled} onClick={onToggleCompare}>{isCompared ? 'Remove comparison' : 'Compare ship'}</button><button type="button" onClick={onOpen}>View ship details</button></div></div></article>
}

function ShipDetail({ ship, snapshot, onBack }: { ship: Ship; snapshot: CharacterSnapshot | null; onBack: () => void }) {
  const [hypothetical, setHypothetical] = useState<Record<number, number>>({})
  const hasSkills = Boolean(snapshot?.skills && snapshot.skillsStatus === 'available')
  const mastery = calculateShipMastery(shipMasteries.get(ship.typeId), masteryCertificates, snapshot?.skills, snapshot?.skillsStatus === 'available')
  const fixedBonuses = [...ship.roleBonuses, ...ship.miscBonuses]
  const activities = curatedActivityLabels(ship)
  const eligibility = evaluateShipEligibility(ship.prerequisites, snapshot?.skills, snapshot?.skillsStatus === 'available')
  const flightReadiness = buildSkillReadiness(ship.prerequisites, snapshot?.skills, snapshot?.queueStatus === 'available' ? snapshot.queue : [])
  const eligibilityLabel = eligibility.status === 'eligible' ? 'Can fly' : eligibility.status === 'ineligible' ? 'Missing ' + eligibility.missing.length + ' skill' + (eligibility.missing.length === 1 ? '' : 's') : 'Eligibility unknown'
  return <section className="panel ship-detail" aria-label={ship.name + ' ship details'}>
    <button className="back-button" type="button" onClick={onBack}>← Back to ship browser</button>
    <header className="detail-header"><div className="ship-mark large" aria-hidden="true">{ship.name.slice(0, 1)}</div><div><p className="eyebrow">SHIP RECORD · SDE {ship.typeId}</p><h2>{ship.name}</h2><p>{ship.faction} · {ship.shipTreeGroup ?? ship.group} · Tech {formatTechLevel(ship.techLevel)}</p><span className={'status ' + eligibility.status}>{eligibilityLabel}</span></div></header>
    <p className="detail-description">{ship.description || 'SDE description unavailable.'}</p>
    <section className="detail-section"><h3>Ship hierarchy</h3><p className="detail-muted">Ship Tree group: {ship.shipTreeGroup ?? 'Not assigned in SDE'} · Inventory group: {ship.group} · Meta group: {ship.metaGroup ?? 'Unknown'}</p></section>
    <section className="detail-section"><h3>Base characteristics and fitting</h3>
      <div className="attribute-grid">{shipCharacteristicSpecs.filter((spec) => spec.attributeId).map((spec) => { const definition = dogmaAttributeDefinitions.get(spec.attributeId!); return <div className="attribute-row" key={spec.id}><span>{definition?.displayName ?? spec.label}</span><strong>{formatSdeValue(getShipCharacteristicValue(ship, spec.id), definition?.unitDisplayName)}</strong></div> })}</div>
      <h4 className="subsection-heading">Base fitting projection</h4>
      <div className="fitting-grid">{fittingFields.map((field) => <div className="attribute-row" key={field.key}><span>{field.label}</span><strong>{formatSdeValue(ship.fitting[field.key])}</strong></div>)}</div>
      <p className="source-note">These are base values preserved from the pinned CCP SDE, plus the importer’s explicit fitting projection. They are not fitted, character-skilled or combat-simulated statistics.</p>
    </section>
    <section className="detail-section"><h3>Intended activities</h3>{activities.length > 0 ? <div className="activity-grid">{activities.map((activity) => <span className="activity-tag" key={activity}>✓ {activity}</span>)}</div> : <p className="detail-muted">No curated activity mapping for this hull yet.</p>}<p className="source-note">Career and activity associations are curated classifications. They are not claimed as SDE fields.</p></section>
    <section className="detail-section"><h3>Community role evidence</h3>{ship.communityRoleEvidence.length > 0 ? <div className="community-evidence-list">{ship.communityRoleEvidence.map((entry) => <div className="community-evidence" key={entry.role + '-' + entry.text}><strong>{entry.role}</strong><span>{entry.text}</span></div>)}</div> : <p className="detail-muted">No community role evidence is attached to this hull.</p>}<p className="source-note"><a href={communityRoleSource.url} target="_blank" rel="noreferrer">{communityRoleSource.title} ↗</a> · Retrieved {shipCatalog.communityRoleRetrievedAt}. {communityRoleSource.caveat}</p></section>
    <section className="detail-section"><div className="section-heading"><h3>Skill-dependent ship bonuses</h3><span className="source-pill">Bonus-driver skills</span></div><p className="detail-muted">These skills scale the SDE bonuses below; they are separate from the direct hull requirements shown next. A shared skill such as Covert Ops comes from the hull's published bonus definition, not from assigning a skill to its Ship Tree subgroup. Current values use active level; trained level and the scenario slider stay separate.</p><SkillProgress mastery={mastery} />{ship.skillBonuses.map((skill) => { const levels = getSkillLevels(snapshot, skill.skillId); const scenario = hypothetical[skill.skillId] ?? levels.active ?? 0; return <div className="skill-block" key={skill.skillId}><div className="skill-heading"><div><strong>{skill.skillName}</strong><small>Bonus driver · Skill ID {skill.skillId}</small></div><span>{levels.active == null ? 'Active: unknown' : 'Active: ' + levels.active + '/5'} · {levels.trained == null ? 'Trained: unknown' : 'Trained: ' + levels.trained + '/5'}</span></div><label className="scenario-control">Hypothetical level: <b>{scenario}/5</b><input type="range" min="0" max="5" value={scenario} onChange={(event) => setHypothetical((current) => ({ ...current, [skill.skillId]: Number(event.target.value) }))} /></label>{skill.bonuses.map((bonus, index) => <div className="bonus-row" key={skill.skillId + '-' + index}><div><strong>{formatTrait(bonus)}</strong><small>Per skill level · {bonus.text}</small></div><div className="bonus-values"><span><small>Current at active</small>{formatProjectedBonus(bonus, levels.active)}</span><span><small>Scenario</small>{formatTrait(bonus, scenario)}</span><span><small>Maximum V</small>{formatProjectedBonus(bonus, 5)}</span></div></div>)}</div> })}{!hasSkills && <p className="unknown-box">Connect a character to show active and trained bonus-driver levels. The controls above remain hypothetical.</p>}</section>
    <ShipMasteryRequirements ship={ship} snapshot={snapshot} />
    <section className="detail-section"><div className="section-heading"><h3>Skills required to fly this hull</h3><span className="source-pill">Direct SDE requirements</span></div><p className="detail-muted">These rows come only from this hull's published required-skill records. They are not copied from the Ship Tree subgroup and do not include unverified transitive skills.</p>{flightReadiness.length === 0 ? <p className="detail-muted">No direct hull skill requirements are present in this SDE record.</p> : <div className="hull-skill-list">{flightReadiness.map((requirement) => { const levels = getSkillLevels(snapshot, requirement.skillId); const state = getFlightRequirementState(requirement, snapshot); const statusText = state === 'met' ? 'Requirement met' : state === 'missing' ? (requirement.finishDate ? `Missing · queued until ${formatDate(requirement.finishDate)}` : 'Missing · no queue ETA') : 'Skill data unavailable'; return <div className={'hull-skill-row ' + state} key={requirement.skillId}><div><strong>{requirement.skillName}</strong><small>Required {requirement.level}/5 · Active {formatSkillLevel(levels.active)} · Trained {formatSkillLevel(levels.trained)}</small></div><span>{statusText}</span></div> })}</div>}<p className="source-note">Active levels determine whether the hull can be flown now. Trained levels show progress. Queue ETAs are displayed only when the private ESI snapshot has a matching finish time.</p></section>
    <section className="detail-section"><h3>Fixed role bonuses and capabilities</h3>{fixedBonuses.length === 0 ? <p className="detail-muted">No fixed role bonuses are present in this SDE record.</p> : <div className="fixed-list">{fixedBonuses.map((bonus, index) => <div className="fixed-row" key={index}><span className="fixed-kind">{bonus.kind === 'capability' ? 'Capability' : 'Fixed role bonus'}</span><strong>{formatTrait(bonus)}</strong></div>)}</div>}<p className="detail-muted">Role, miscellaneous and capability records above are normalized from the imported SDE typeBonus record.</p></section>
    <footer className="record-footer"><span>Source: CCP Static Data Export {shipCatalog.sdeRelease} · build {shipCatalog.sdeBuild}</span><span>Coverage: {shipCatalog.coverage}</span></footer>
  </section>
}


function ShipBrowser({ snapshot, initialShipId }: { snapshot: CharacterSnapshot | null; initialShipId?: number | null }) {
  const [initialFilters] = useState(() => parseShipFilterState(window.location.search))
  const [search, setSearch] = useState(initialFilters.search)
  const [career, setCareer] = useState(initialFilters.career)
  const [group, setGroup] = useState(initialFilters.group)
  const [treeGroup, setTreeGroup] = useState(initialFilters.treeGroup)
  const [tech, setTech] = useState(initialFilters.tech)
  const [faction, setFaction] = useState(initialFilters.faction)
  const [communityRole, setCommunityRole] = useState(initialFilters.communityRole)
  const [characteristics, setCharacteristics] = useState<string[]>(initialFilters.characteristics)
  const [characteristicMode, setCharacteristicMode] = useState<'and' | 'or'>(initialFilters.characteristicMode)
  const [selectedShipId, setSelectedShipId] = useState<number | null>(initialShipId ?? null)
  const [onlyFly, setOnlyFly] = useState(initialFilters.onlyFly)
  // Keep comparison IDs separate from matchingShips so filters never silently
  // discard a hull the user already selected for side-by-side review.
  const [comparisonIds, setComparisonIds] = useState(() => parseShipComparisonState(window.location.search).filter((shipId) => ships.some((ship) => ship.typeId === shipId)))
  const { groups: groupOptions, treeGroups: treeGroupOptions, factions: factionOptions, communityRoles: communityRoleOptions } = getShipFilterOptions(ships)
  const careerCounts = new Map(careerLabels.map((label) => [label, ships.filter((ship) => curatedCareerLabels(ship).includes(label)).length]))
  const factionCounts = new Map(factionOptions.map(({ id }) => [id, ships.filter((ship) => String(ship.factionId ?? 'unknown') === id).length]))
  const communityRoleCounts = new Map(communityRoleOptions.map(({ id }) => [id, ships.filter((ship) => ship.communityRoles.includes(id)).length]))
  const unclassifiedCareerCount = ships.filter((ship) => curatedCareerLabels(ship).length === 0).length
  const matchingShips = useMemo(() => ships.filter((ship) => {
    const eligibility = evaluateShipEligibility(ship.prerequisites, snapshot?.skills, snapshot?.skillsStatus === 'available')
    return shipMatchesFilters({ ...ship, careers: curatedCareerLabels(ship) }, { search, career, group, treeGroup, tech, faction, communityRole, characteristics, characteristicMode, onlyFly }, eligibility.status)
  }), [career, characteristicMode, characteristics, communityRole, faction, group, onlyFly, search, snapshot, tech, treeGroup])
  const selectedShip = ships.find((ship) => ship.typeId === selectedShipId)
  const comparisonShips = comparisonIds.map((shipId) => ships.find((ship) => ship.typeId === shipId)).filter((ship): ship is Ship => Boolean(ship))
  const toggleComparison = (shipId: number) => setComparisonIds((current) => toggleShipComparisonSelection(current, shipId))
  const resetFilters = () => { setSearch(''); setCareer('all'); setGroup('all'); setTreeGroup('all'); setTech('all'); setFaction('all'); setCommunityRole('all'); setCharacteristics([]); setCharacteristicMode('and'); setOnlyFly(false) }
  useEffect(() => {
    // Replace only the public filter keys. This preserves view/hash state and
    // prevents private character identity or snapshot data from entering URLs.
    const url = new URL(window.location.href)
    for (const key of ['q', 'career', 'group', 'tree', 'tech', 'faction', 'role', 'characteristics', 'mode', 'onlyFly', 'compare']) url.searchParams.delete(key)
    for (const [key, value] of serializeShipFilterState({ search, career, group, treeGroup, tech, faction, communityRole, characteristics, characteristicMode, onlyFly })) url.searchParams.set(key, value)
    for (const [key, value] of serializeShipComparisonState(comparisonIds)) url.searchParams.set(key, value)
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  }, [career, characteristicMode, characteristics, comparisonIds, communityRole, faction, group, onlyFly, search, tech, treeGroup])
  if (selectedShip) return <ShipDetail ship={selectedShip} snapshot={snapshot} onBack={() => setSelectedShipId(null)} />
  return <section className="panel ship-browser" aria-label="Ship browser">
    <div className="section-heading"><div><p className="eyebrow">SHIP-FIRST REFERENCE</p><h2>Ship browser</h2></div><span className="source-pill">{shipCatalog.coverage}</span></div>
    <label className="search-field">Search SDE ship records and community role evidence<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Heron, exploration, probe strength…" /></label>
    <p className="source-note">SDE-backed filters remain separate from the curated Career filter. The canonical activity catalog currently has reviewed activity guidance for {curatedActivityShipCount} of {ships.length} hulls; the remaining records stay explicitly unknown until reviewed. Community role evidence is an additional source-linked filter from the pinned EVE University Wiki snapshot; it is not an official career field. Ship characteristics match exact positive SDE attributes or the importer’s explicit base fitting projection. “Only ships I can fly” combines SDE hull prerequisites with the character skill snapshot. URL filter state restores public choices; character identity stays private.</p>
    <div className="filter-grid">
      <label>Career (curated)<select value={career} onChange={(event) => setCareer(event.target.value)}><option value="all">All ships</option>{careerLabels.map((entry) => <option key={entry} value={entry}>{entry} ({careerCounts.get(entry)})</option>)}<option value="unclassified">Unclassified ({unclassifiedCareerCount})</option></select></label>
      <label>Community role (wiki evidence)<select value={communityRole} onChange={(event) => setCommunityRole(event.target.value)}><option value="all">All community roles</option>{communityRoleOptions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} ({communityRoleCounts.get(entry.id)})</option>)}</select></label>
      <label>Ship Tree class (SDE)<select value={treeGroup} onChange={(event) => setTreeGroup(event.target.value)}><option value="all">All Ship Tree classes</option>{treeGroupOptions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
      <label>Inventory group (SDE)<select value={group} onChange={(event) => setGroup(event.target.value)}><option value="all">All groups</option>{groupOptions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
      <label>Technology (SDE)<select value={tech} onChange={(event) => setTech(event.target.value)}><option value="all">All technology levels</option><option value="1">Tech I</option><option value="2">Tech II</option><option value="3">Tech III</option></select></label>
      <label>Faction (SDE)<select value={faction} onChange={(event) => setFaction(event.target.value)}><option value="all">All factions</option>{factionOptions.map((entry) => <option key={entry.id} value={entry.id}>{entry.name} ({factionCounts.get(entry.id)})</option>)}</select></label>
    </div>
    <CharacteristicFilter selected={characteristics} mode={characteristicMode} onAdd={(characteristic) => setCharacteristics((current) => [...current, characteristic])} onRemove={(characteristic) => setCharacteristics((current) => current.filter((entry) => entry !== characteristic))} onModeChange={setCharacteristicMode} />
    <div className="eligibility-row"><label className="disabled-control"><input type="checkbox" checked={onlyFly} disabled={!snapshot?.skills || snapshot.skillsStatus !== 'available'} onChange={(event) => setOnlyFly(event.target.checked)} /> Only ships I can fly</label><span>{snapshot?.skillsStatus === 'available' ? 'Uses active skill levels from the latest snapshot.' : 'Connect a complete character snapshot to evaluate flight prerequisites.'}</span><button className="text-button" type="button" onClick={resetFilters}>Reset filters</button></div>
    <div className="results-heading"><span>{matchingShips.length} matching ship{matchingShips.length === 1 ? '' : 's'}</span><span>{comparisonIds.length}/4 selected for comparison</span>{comparisonIds.length > 0 && <button className="text-button" type="button" onClick={() => setComparisonIds([])}>Clear comparison</button>}</div>
    {comparisonShips.length >= 2 && <ShipComparison ships={comparisonShips} snapshot={snapshot} onToggle={toggleComparison} />}
    {comparisonShips.length === 1 && <p className="source-note">One ship selected. Select at least one more hull to compare side by side.</p>}
    <div className="ship-list">{matchingShips.map((ship) => <ShipCard key={ship.typeId} ship={ship} eligibility={evaluateShipEligibility(ship.prerequisites, snapshot?.skills, snapshot?.skillsStatus === 'available')} isCompared={comparisonIds.includes(ship.typeId)} compareDisabled={comparisonIds.length >= 4 && !comparisonIds.includes(ship.typeId)} onToggleCompare={() => toggleComparison(ship.typeId)} onOpen={() => setSelectedShipId(ship.typeId)} />)}{matchingShips.length === 0 && <p className="empty-state">No SDE ships match these filters. Unknown data is not treated as a match.</p>}</div>
    <p className="coverage-note">{shipCatalog.coverage} Module fitting eligibility, clone/account restrictions, and full Dogma simulation remain separate work.</p>
  </section>
}

async function readOwnerCharacters() {
  // Firebase Auth protects this owner-scoped read. EVE credentials never enter
  // the browser; the private Apps Script deployment writes these documents.
  const result = await getDocs(collection(getFirestore(firebaseApp), 'owners', OWNER_UID, 'characters'))
  return result.docs.map((entry) => ({ id: entry.id, name: entry.data().characterName || entry.id, syncedAt: entry.data().syncedAt, lastSyncAttemptAt: entry.data().lastSyncAttemptAt, lastSyncStatus: entry.data().lastSyncStatus, skillCount: entry.data().skillCount, totalSp: entry.data().totalSp, queueCount: entry.data().queueCount, queueStatus: entry.data().queueStatus, queueScopeStatus: entry.data().queueScopeStatus, attributesStatus: entry.data().attributesStatus, attributesScopeStatus: entry.data().attributesScopeStatus }))
}

function App() {
  const initialView = new URLSearchParams(window.location.search).get('view')
  const initialSyncResult = syncResultFromSearch(window.location.search)
  const [view, setView] = useState<View>(() => initialView === 'bonuses' || initialView === 'tree' || initialView === 'activities' || initialView === 'characters' || initialView === 'skills' || initialView === 'fittings' ? initialView : 'ships')
  const [characters, setCharacters] = useState<Character[]>([])
  const [characterId, setCharacterId] = useState('')
  const [snapshot, setSnapshot] = useState<CharacterSnapshot | null>(null)
  const [snapshotLoading, setSnapshotLoading] = useState(false)
  const [connectionError, setConnectionError] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncPending, setSyncPending] = useState(false)
  const [characterModalOpen, setCharacterModalOpen] = useState(Boolean(initialSyncResult))
  const [syncResult, setSyncResult] = useState<SyncResult | null>(initialSyncResult)
  const [snapshotReloadNonce, setSnapshotReloadNonce] = useState(0)
  const [requestedShipId, setRequestedShipId] = useState<number | null>(null)
  const pendingSync = useRef<PendingSync | null>(null)
  const character = characters.find((entry) => entry.id === characterId)

  function changeView(nextView: View) { setView(nextView); const url = new URL(window.location.href); if (nextView === 'ships') url.searchParams.delete('view'); else url.searchParams.set('view', nextView); window.history.pushState({}, '', url.pathname + url.search + url.hash) }
  function openShip(shipId: number) { setRequestedShipId(shipId); changeView('ships') }
  function selectCharacter(nextCharacterId: string) { setSnapshot(null); setCharacterId(nextCharacterId) }
  async function loadCharacters() { const entries = await readOwnerCharacters(); setCharacters(entries); const preferredId = initialSyncResult ? selectCharacterId(entries) : ''; setCharacterId((current) => selectCharacterId(entries, current, preferredId)); return entries }
  async function connectCharacter() { setConnecting(true); setConnectionError(''); try { await signInOwner(); await loadCharacters() } catch (error) { setConnectionError(error instanceof Error ? error.message : 'Character lookup failed.') } finally { setConnecting(false) } }
  async function syncCharacter() {
    setSyncing(true); setSyncPending(false); setSyncResult(null); setConnectionError('');
    const requestId = crypto.randomUUID();
    const startedAt = Date.now();
    const syncWindow = window.open('about:blank', `eve-sync-${requestId}`, 'popup,width=520,height=700');
    if (!syncWindow) { setConnectionError('The secure EVE sync window was blocked. Allow pop-ups for EVE Career Manager and try again.'); setSyncing(false); return }
    syncWindow.document.title = 'EVE Career Manager'
    syncWindow.document.body.textContent = 'Preparing secure EVE sync…'
    try {
      // Firebase sign-in authorizes the Firestore read. EVE OAuth stays in the
      // private Apps Script popup, keeping EVE secrets and tokens server-side.
      await signInOwner();
      const selectedCharacterId = characterId || (await loadCharacters())[0]?.id;
      if (!selectedCharacterId) throw new Error('Connect an EVE character before syncing.');
      // The URL contains only the selected character ID; Apps Script validates it
      // against the EVE token before writing the owner-scoped snapshot.
      if (syncWindow.closed) throw new Error('The secure EVE sync window was closed before authentication finished.');
      const syncUrl = buildEveSyncUrl(EVE_SYNC_URL, selectedCharacterId, requestId);
      // The popup was opened directly from the click handler so it is not
      // blocked after the async Firebase owner check. Its Firebase-origin relay
      // forwards one typed Apps Script result and closes the popup; no browser
      // secret is sent to Apps Script.
      pendingSync.current = { characterId: selectedCharacterId, requestId, popup: syncWindow, startedAt };
      installSyncPopupRelay(syncWindow, syncUrl, requestId, selectedCharacterId);
      setSyncPending(true);
      setSyncing(false);
    } catch (error) { syncWindow.close(); setConnectionError(error instanceof Error ? error.message : 'EVE sync could not be started.'); setSyncing(false) }
  }
  function manageEveAuthorization() {
    try { window.location.assign(buildEveManagementUrl(EVE_SYNC_URL)) } catch (error) { setConnectionError(error instanceof Error ? error.message : 'EVE authorization management could not be opened.') }
  }
  function openCharacterModal() { setCharacterModalOpen(true); void connectCharacter() }
  useEffect(() => {
    if (!initialSyncResult) return
    const url = new URL(window.location.href)
    url.searchParams.delete('sync')
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  }, [initialSyncResult])
  useEffect(() => { let cancelled = false; void (async () => { try { if (!await getSignedInOwner() || cancelled) return; await loadCharacters() } catch (error) { if (!cancelled) setConnectionError(error instanceof Error ? error.message : 'Character lookup failed.') } })(); return () => { cancelled = true } }, [])
  useEffect(() => {
    function handleEveSyncMessage(event: MessageEvent<unknown>) {
      const pending = pendingSync.current
      if (!pending || event.source !== pending.popup || !isForwardedSyncMessageOrigin(event.origin)) return
      const message = parseEveSyncMessage(event.data)
      if (!message || message.requestId !== pending.requestId || message.characterId !== pending.characterId) return
      pendingSync.current = null
      setSyncPending(false)
      setConnectionError('')
      setSyncResult(message.status)
      setSnapshotReloadNonce((current) => current + 1)
      void loadCharacters().catch((error) => setConnectionError(error instanceof Error ? error.message : 'Character lookup failed.'))
    }
    window.addEventListener('message', handleEveSyncMessage)
    async function recoverClosedPopup(pending: PendingSync) {
      if (pending.recovering || pendingSync.current !== pending) return
      pending.recovering = true
      try {
        // A successful Apps Script write may have happened even when the
        // browser dropped the final postMessage during popup teardown. Read
        // only the owner metadata to recover that result; never infer success
        // from the popup closing by itself.
        const entries = await loadCharacters()
        if (pendingSync.current !== pending) return
        const character = entries.find((entry) => entry.id === pending.characterId)
        const result = recoverClosedSyncResult(character?.lastSyncStatus, dateValueMillis(character?.lastSyncAttemptAt), pending.startedAt - SYNC_RESULT_CLOCK_SKEW_MS)
        pendingSync.current = null
        setSyncPending(false)
        if (!result) {
          setConnectionError('The EVE sync window closed before it reported a result, and no new sync attempt was recorded.')
          return
        }
        setConnectionError('')
        setSyncResult(result)
        setSnapshotReloadNonce((current) => current + 1)
      } catch (error) {
        if (pendingSync.current !== pending) return
        pendingSync.current = null
        setSyncPending(false)
        setConnectionError(error instanceof Error ? error.message : 'Character lookup failed while recovering the sync result.')
      }
    }
    const popupWatcher = window.setInterval(() => {
      const pending = pendingSync.current
      if (!pending || !pending.popup.closed) return
      // The relay posts the result before closing; allow that cross-window
      // message to arrive before treating the close as a failed sync.
      if (pending.closedAt == null) { pending.closedAt = Date.now(); return }
      if (Date.now() - pending.closedAt < SYNC_RESULT_GRACE_MS) return
      void recoverClosedPopup(pending)
    }, 500)
    return () => { window.removeEventListener('message', handleEveSyncMessage); window.clearInterval(popupWatcher) }
  }, [])
  useEffect(() => {
    if (!characterId) { setSnapshot(null); setSnapshotLoading(false); return }
    let cancelled = false;
    setSnapshot(null); setSnapshotLoading(true);
    void (async () => {
      try {
        // Changing the selected character clears the old snapshot immediately;
        // the cancellation guard prevents a slower previous read from restoring it.
        await signInOwner();
        const result = await getDocs(query(collection(getFirestore(firebaseApp), 'owners', OWNER_UID, 'characters', characterId, 'snapshots'), orderBy('revision', 'desc'), limit(1)));
        if (result.empty) throw new Error('Character snapshot is missing.');
        if (!cancelled) setSnapshot(result.docs[0].data() as CharacterSnapshot)
      } catch (error) { if (!cancelled) setConnectionError(error instanceof Error ? error.message : 'Character snapshot lookup failed.') }
      finally { if (!cancelled) setSnapshotLoading(false) }
    })();
    return () => { cancelled = true }
  }, [characterId, snapshotReloadNonce])

  const navigation: Array<{ id: View; label: string; icon: string }> = [{ id: 'ships', label: 'Ship Browser', icon: '▤' }, { id: 'tree', label: 'Ship Tree', icon: '⌘' }, { id: 'bonuses', label: 'Ship Bonuses', icon: '◈' }, { id: 'fittings', label: 'Fittings', icon: '⌁' }]
  const pageTitle = view === 'ships' ? 'Ship browser' : view === 'tree' ? 'Ship Tree' : view === 'bonuses' ? 'Ship bonus encyclopedia' : view === 'characters' ? 'Characters' : view === 'skills' ? 'Skill Planner' : view === 'fittings' ? 'Module catalogue' : 'Careers & Activities'
  return <div className="app-shell"><aside className="sidebar"><div className="brand"><span className="brand-mark">◉</span><span>EVE Career Manager</span></div><nav aria-label="Main navigation"><button type="button" className={'nav-item ' + (view === 'activities' ? 'active' : '')} onClick={() => changeView('activities')}><span>⌂</span>Careers &amp; Activities</button><button type="button" className={'nav-item ' + (view === 'characters' ? 'active' : '')} onClick={() => { changeView('characters'); openCharacterModal() }}><span>♙</span>Characters</button><p className="nav-label">CAREERS</p>{careerLabels.map((entry) => <button type="button" className="nav-item" key={entry} onClick={() => changeView('activities')}><span>·</span>{entry}</button>)}<p className="nav-label">REFERENCE</p>{navigation.map((entry) => <button type="button" className={'nav-item ' + (view === entry.id ? 'active' : '')} key={entry.id} onClick={() => changeView(entry.id)}><span>{entry.icon}</span>{entry.label}</button>)}</nav><div className="sidebar-foot"><span className="online-dot" />Classic Firebase Hosting · Spark</div></aside><div className="workspace"><header className="topbar"><div><p className="eyebrow">PERSONAL EVE REFERENCE</p><h1>{pageTitle}</h1></div><button className="character-button" type="button" aria-label={character ? `Open character sync for ${character.name}` : 'Open character sync'} onClick={openCharacterModal}><span className="account-mark">♙</span><span>{connecting ? 'Connecting…' : character?.name ?? 'Characters'}</span><span>⌄</span></button></header>{connectionError && <p className="connection-error">{connectionError}</p>}{view === 'ships' ? <ShipBrowser snapshot={snapshot} initialShipId={requestedShipId} /> : view === 'tree' ? <EveStyleShipTree snapshot={snapshot} onOpenShip={openShip} /> : view === 'bonuses' ? <BonusEncyclopedia /> : view === 'characters' ? <CharacterPanel characters={characters} characterId={characterId} snapshot={snapshot} loading={snapshotLoading} onSelect={selectCharacter} /> : view === 'skills' ? <SkillsWorkspace character={character} snapshot={snapshot} /> : view === 'fittings' ? <ModuleBrowser snapshot={snapshot} /> : <ActivityBrowser onOpenShip={openShip} onChangeView={changeView} />}</div>{characterModalOpen && <CharacterSyncModal characters={characters} characterId={characterId} snapshot={snapshot} loading={snapshotLoading} syncing={syncing} syncPending={syncPending} syncResult={syncResult} onConnect={() => void connectCharacter()} onSync={syncCharacter} onManage={manageEveAuthorization} onSelect={selectCharacter} onClose={() => { setCharacterModalOpen(false); setSyncResult(null) }} />}</div>
}



createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
