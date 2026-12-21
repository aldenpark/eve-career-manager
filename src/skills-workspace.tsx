import { useMemo, useState } from 'react'
import { calculateQueueSkillProgress } from '../packages/domain/character-queue.mjs'
import { dateValueMillis } from '../packages/domain/date-value.mjs'
import { buildSkillPrerequisiteGraph } from '../packages/domain/skill-graph.mjs'
import shipCatalog from '../data/generated/ship-catalog.json'

type DateValue = string | { toDate: () => Date }
type SnapshotStatus = 'available' | 'unavailable' | 'denied-scope' | 'error' | 'unknown'
type ScopeStatus = 'granted' | 'not-granted' | 'unknown'
type CharacterSkill = { skillId: number | string; activeLevel?: number; trainedLevel?: number; skillPoints?: number }
type QueueEntry = { queuePosition: number; skillId: number | string; finishedLevel: number; startDate?: DateValue; finishDate?: DateValue; levelEndSp?: number; levelStartSp?: number; trainingStartSp?: number }
type SkillsSnapshot = { totalSp?: number; skillCount?: number; skillsStatus?: SnapshotStatus; skills?: CharacterSkill[]; queueStatus?: SnapshotStatus; queueScopeStatus?: ScopeStatus; queue?: QueueEntry[]; syncedAt?: DateValue }
type CharacterSummary = { name: string; totalSp?: number; skillCount?: number }
type SkillPrerequisite = { skillId: number; skillName: string; level: number }
type SdeSkill = { skillId: number; groupId: number; name: string; prerequisites?: SkillPrerequisite[] }
type SkillGraphNode = { skillId: number; skillName: string; requiredLevel?: number; prerequisites: SkillGraphNode[]; status: 'known' | 'unknown' | 'cycle' }
type SdeFaction = { factionId: number; name: string }
type PlanTab = 'certified' | 'personal' | 'corporation'

const sdeSkills = shipCatalog.skills as SdeSkill[]
const skillsById = new Map(sdeSkills.map((skill) => [skill.skillId, skill]))
const sdeFactions = shipCatalog.shipTreeFactions as SdeFaction[]

function formatSkillPoints(value?: number): string {
  return value == null ? 'Unknown' : value.toLocaleString()
}

function formatDate(value?: DateValue): string {
  if (!value) return 'Unknown'
  const timestamp = dateValueMillis(value)
  return Number.isFinite(timestamp) ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp) : 'Unknown'
}

function formatRemaining(value?: DateValue, now = Date.now()): string {
  if (!value) return 'ETA unknown'
  const timestamp = dateValueMillis(value)
  if (!Number.isFinite(timestamp)) return 'ETA unknown'
  const minutes = Math.max(0, Math.floor((timestamp - now) / 60000))
  if (minutes === 0) return 'Due or complete'
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const rest = minutes % 60
  return `${days > 0 ? `${days}d ` : ''}${hours > 0 ? `${hours}h ` : ''}${rest}m`
}

function skillName(skillId: number | string): string {
  return skillsById.get(Number(skillId))?.name ?? `Unknown skill (${skillId})`
}

function levelLabel(level?: number): string {
  return level == null ? '—' : String(level)
}

function getSkillState(snapshot: SkillsSnapshot | null, skillId: number): CharacterSkill | undefined {
  return snapshot?.skills?.find((skill) => Number(skill.skillId) === skillId)
}

function prerequisiteStatus(node: SkillGraphNode, snapshot: SkillsSnapshot | null): string {
  if (node.status === 'unknown') return 'Unknown SDE skill'
  if (node.status === 'cycle') return 'Cycle detected'
  if (node.requiredLevel == null) return 'Selected skill'
  if (snapshot?.skillsStatus !== 'available') return 'Character level unknown'
  const activeLevel = getSkillState(snapshot, node.skillId)?.activeLevel
  if (activeLevel == null) return 'Missing from snapshot'
  return activeLevel >= node.requiredLevel ? `Met · ${activeLevel}/${node.requiredLevel}` : `Missing · ${activeLevel}/${node.requiredLevel}`
}

function SkillPrerequisiteTree({ node, snapshot }: { node: SkillGraphNode; snapshot: SkillsSnapshot | null }) {
  return <li className={'skill-prerequisite-node ' + node.status}><div><strong>{node.skillName}</strong><span>{prerequisiteStatus(node, snapshot)}</span></div>{node.prerequisites.length > 0 && <ul>{node.prerequisites.map((child, index) => <SkillPrerequisiteTree key={`${child.skillId}-${child.requiredLevel ?? 'root'}-${index}`} node={child} snapshot={snapshot} />)}</ul>}</li>
}

function queueProgress(entry: QueueEntry, snapshot: SkillsSnapshot | null): string {
  const currentSp = getSkillState(snapshot, Number(entry.skillId))?.skillPoints
  const progress = calculateQueueSkillProgress(currentSp, entry.levelStartSp, entry.levelEndSp)
  if (!progress) return entry.levelEndSp == null ? 'Unknown SP' : `Target ${formatSkillPoints(entry.levelEndSp)} SP`
  return `${Math.round(progress.percent)}% · ${formatSkillPoints(progress.currentSp)} / ${formatSkillPoints(progress.levelEndSp)}`
}

function LevelBoxes({ level }: { level?: number }) {
  return <span className="skill-level-boxes" aria-label={level == null ? 'Level unknown' : `Level ${level} of 5`}>{[1, 2, 3, 4, 5].map((entry) => <i className={level != null && entry <= level ? 'filled' : ''} key={entry} />)}</span>
}

function scopeStatusLabel(status?: ScopeStatus): string {
  return status === 'granted' ? 'Granted' : status === 'not-granted' ? 'Not granted' : 'Unknown'
}

function TrainingQueueRail({ snapshot }: { snapshot: SkillsSnapshot | null }) {
  const status = snapshot?.queueStatus ?? 'unknown'
  const scopeStatus = snapshot?.queueScopeStatus ?? 'unknown'
  const queue = [...(snapshot?.queue ?? [])].sort((left, right) => left.queuePosition - right.queuePosition)
  return <aside className="skills-queue-rail" aria-label="Training Queue">
    <div className="skills-rail-heading"><div><p className="eyebrow">READ-ONLY ESI DATA</p><h2>Training Queue</h2></div><span className={'snapshot-status ' + status}>{status === 'available' ? queue.length : '—'}</span></div>
    {status === 'available' ? queue.length > 0 ? <div className="skills-queue-list">{queue.map((entry) => <article className="skills-queue-item" key={entry.queuePosition}><div className="queue-item-top"><LevelBoxes level={entry.finishedLevel} /><span>#{entry.queuePosition + 1}</span></div><strong>{skillName(entry.skillId)}</strong><div className="queue-item-meta"><span>Target {entry.finishedLevel}/5</span><span>{formatRemaining(entry.finishDate)}</span></div><small>{queueProgress(entry, snapshot)}</small><time dateTime={typeof entry.finishDate === 'string' ? entry.finishDate : undefined}>{formatDate(entry.finishDate)}</time></article>)}</div> : <p className="skills-empty">The latest ESI snapshot reports an empty queue.</p> : <div className="skills-queue-unavailable"><strong>{scopeStatus === 'not-granted' ? 'Queue scope not granted' : status === 'denied-scope' ? 'Queue request denied' : status === 'unavailable' ? 'Queue unavailable' : status === 'error' ? 'Queue sync failed' : 'Queue status unknown'}</strong><p>No training order or ETA is inferred. The queue remains read-only and optional.</p><small>Scope status: {scopeStatusLabel(scopeStatus)}. {scopeStatus === 'not-granted' ? 'Reauthorize EVE, then sync again.' : scopeStatus === 'granted' ? 'The scope is granted; this snapshot did not return queue data.' : 'The app cannot determine the granted scope from this snapshot.'}</small></div>}
    <div className="skills-rail-footer"><span>Queue total</span><strong>{status === 'available' ? queue.length : 'Unknown'}</strong></div>
  </aside>
}

function SkillCatalogue({ snapshot }: { snapshot: SkillsSnapshot | null }) {
  const groups = useMemo(() => [...new Map(sdeSkills.map((skill) => [skill.groupId, sdeSkills.filter((candidate) => candidate.groupId === skill.groupId)])).entries()].sort((left, right) => left[0] - right[0]), [])
  const [selectedGroup, setSelectedGroup] = useState(() => groups[0]?.[0] ?? 0)
  const [selectedSkillId, setSelectedSkillId] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const groupSkills = groups.find(([groupId]) => groupId === selectedGroup)?.[1] ?? []
  const normalizedSearch = search.trim().toLowerCase()
  const filteredSkills = groupSkills.filter((skill) => !normalizedSearch || skill.name.toLowerCase().includes(normalizedSearch))
  const selectedSkill = sdeSkills.find((skill) => skill.skillId === selectedSkillId)
  const selectedGraph = selectedSkill ? buildSkillPrerequisiteGraph(selectedSkill.skillId, sdeSkills) as SkillGraphNode : null
  const trainedCount = snapshot?.skillsStatus === 'available' ? snapshot.skills?.filter((skill) => (skill.trainedLevel ?? 0) > 0).length ?? 0 : null
  return <div className="skills-catalogue-layout">
    <aside className="skills-group-list" aria-label="Skill groups"><div className="skills-group-heading"><span>Skill groups</span><small>{groups.length} SDE groups</small></div>{groups.map(([groupId, entries]) => <button type="button" className={selectedGroup === groupId ? 'selected' : ''} key={groupId} onClick={() => setSelectedGroup(groupId)}><span>SDE Group {groupId}</span><b>{entries.length}</b></button>)}</aside>
    <section className="skills-catalogue-main"><div className="skills-catalogue-toolbar"><label>Search catalogue<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search skills…" /></label><div className="skills-catalogue-stats"><span><b>{filteredSkills.length}</b> shown</span><span><b>{trainedCount == null ? '—' : trainedCount}</b> trained</span></div></div><p className="source-note">Skill names, group IDs and prerequisite edges come from the pinned SDE registry. Character readiness uses active ESI levels; missing character data stays unknown.</p><div className="skills-list" role="list">{filteredSkills.map((skill) => { const state = getSkillState(snapshot, skill.skillId); const active = snapshot?.skillsStatus === 'available' ? state?.activeLevel ?? 0 : undefined; const trained = snapshot?.skillsStatus === 'available' ? state?.trainedLevel ?? 0 : undefined; return <article className={'catalogue-skill ' + (selectedSkillId === skill.skillId ? 'selected' : '')} key={skill.skillId} role="listitem"><div className="catalogue-skill-name"><strong>{skill.name}</strong><small>Skill ID {skill.skillId} · SDE Group {skill.groupId}</small></div><div className="catalogue-skill-level"><span>Active <b>{levelLabel(active)}/5</b></span><LevelBoxes level={active} /></div><div className="catalogue-skill-level"><span>Trained <b>{levelLabel(trained)}/5</b></span><LevelBoxes level={trained} /></div><div className="catalogue-skill-sp"><span>SP</span><b>{formatSkillPoints(state?.skillPoints)}</b></div><button type="button" className="skill-detail-button" onClick={() => setSelectedSkillId(skill.skillId)}>{selectedSkillId === skill.skillId ? 'Selected' : 'Prerequisites'}</button></article> })}{filteredSkills.length === 0 && <p className="skills-empty">No skills match this search.</p>}</div>{selectedGraph && <section className="skill-prerequisite-panel" aria-label="Skill prerequisites"><div className="section-heading"><div><p className="eyebrow">OFFICIAL SDE REQUIREMENTS</p><h3>{selectedSkill?.name} prerequisite graph</h3></div><button type="button" className="text-button" onClick={() => setSelectedSkillId(null)}>Close</button></div><p className="source-note">Direct and transitive skill prerequisites from SDE Dogma attributes. This is not a character training plan.</p><ul className="skill-prerequisite-tree"><SkillPrerequisiteTree node={selectedGraph} snapshot={snapshot} /></ul></section>}</section>
  </div>
}

function SkillPlans() {
  const [tab, setTab] = useState<PlanTab>('certified')
  const [career, setCareer] = useState('Explorer')
  const [factionId, setFactionId] = useState('all')
  const labels: Record<PlanTab, string> = { certified: 'Certified plans', personal: 'Personal plans', corporation: 'Corporation plans' }
  const planMessage = tab === 'certified' ? 'Official AIR and faction plan inventory is not imported yet.' : tab === 'personal' ? 'No personal skill plans have been created.' : 'Corporation plans are not connected to this owner-only app.'
  const factionName = factionId === 'all' ? 'all factions' : sdeFactions.find((entry) => String(entry.factionId) === factionId)?.name ?? 'selected faction'
  return <section className="skills-plans"><div className="skills-tabs" role="tablist" aria-label="Skill plan type">{(['certified', 'personal', 'corporation'] as PlanTab[]).map((entry) => <button type="button" role="tab" aria-selected={tab === entry} className={tab === entry ? 'active' : ''} key={entry} onClick={() => setTab(entry)}>{labels[entry]}</button>)}</div>{tab === 'certified' && <div className="skills-plan-filters"><span>Plan family</span>{['Explorer', 'Enforcer', 'Industrialist', 'Soldier'].map((entry) => <button type="button" className={career === entry ? 'active' : ''} key={entry} onClick={() => setCareer(entry)}>{entry}</button>)}<label>Faction context<select aria-label="Faction plan context" value={factionId} onChange={(event) => setFactionId(event.target.value)}><option value="all">All factions</option>{sdeFactions.map((entry) => <option value={entry.factionId} key={entry.factionId}>{entry.name}</option>)}</select></label></div>}<div className="skills-plan-empty"><span className="skills-plan-icon">◈</span><h3>{planMessage}</h3><p>{tab === 'certified' ? `${career} / ${factionName} plans will appear here only after their official labels, skill lists, source and redistribution status are verified.` : tab === 'personal' ? 'Personal plans will remain private and can target a ship, fitting or activity.' : 'Corporation plans are a future source integration, not a fabricated local list.'}</p>{tab === 'personal' && <button type="button" className="character-action" disabled>Create personal plan</button>}</div></section>
}

export function SkillsWorkspace({ character, snapshot, syncing, onSync }: { character?: CharacterSummary; snapshot: SkillsSnapshot | null; syncing: boolean; onSync: () => void }) {
  const [view, setView] = useState<'catalogue' | 'plans'>('catalogue')
  const skillsStatus = snapshot?.skillsStatus ?? 'unknown'
  const skillCount = snapshot?.skillCount ?? character?.skillCount
  const totalSp = snapshot?.totalSp ?? character?.totalSp
  return <section className="panel skills-workspace" aria-label="Skills workspace">
    <div className="section-heading"><div><p className="eyebrow">PERSONAL SKILLS REFERENCE</p><h2>{character?.name ? `${character.name}'s skills` : 'Skills workspace'}</h2></div><div className="skills-header-actions"><span className="source-pill">SDE catalogue · ESI read-only</span><button className="character-action" type="button" onClick={onSync} disabled={syncing}>{syncing ? 'Opening EVE sync…' : 'Sync EVE data'}</button></div></div>
    <div className="skills-summary"><div><span>Total skill points</span><strong>{formatSkillPoints(totalSp)}</strong></div><div><span>Skills in snapshot</span><strong>{skillCount ?? 'Unknown'}</strong></div><div><span>Snapshot status</span><strong className={'snapshot-status ' + skillsStatus}>{skillsStatus === 'available' ? 'Available' : skillsStatus === 'unknown' ? 'Unknown' : skillsStatus}</strong></div><div><span>Last sync</span><strong>{formatDate(snapshot?.syncedAt)}</strong></div></div>
    <div className="skills-workspace-tabs" role="tablist" aria-label="Skills views"><button type="button" role="tab" aria-selected={view === 'catalogue'} className={view === 'catalogue' ? 'active' : ''} onClick={() => setView('catalogue')}>Skill Catalogue</button><button type="button" role="tab" aria-selected={view === 'plans'} className={view === 'plans' ? 'active' : ''} onClick={() => setView('plans')}>Skill Plans</button></div>
    <div className="skills-workspace-grid">{view === 'catalogue' ? <SkillCatalogue snapshot={snapshot} /> : <SkillPlans />}<TrainingQueueRail snapshot={snapshot} /></div>
  </section>
}
