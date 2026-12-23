import { useMemo, useState } from 'react'
import { buildCharacterQueueRows, summarizeCharacterQueueRows } from '../packages/domain/character-queue-view.mjs'
import { dateValueMillis } from '../packages/domain/date-value.mjs'
import { addSkillToPersonalPlan, createPersonalSkillPlan, expandPersonalSkillPlan, normalizePersonalSkillPlans, personalPlanProgress, personalPlanSkillStates, removeSkillFromPersonalPlan, summarizePersonalPlanStates } from '../packages/domain/skill-plans.mjs'
import { buildSkillPrerequisiteGraph } from '../packages/domain/skill-graph.mjs'
import { estimateTrainingPlan } from '../packages/domain/training-plan.mjs'
import shipCatalog from '../data/generated/ship-catalog.json'

type DateValue = string | { toDate: () => Date }
type SnapshotStatus = 'available' | 'unavailable' | 'denied-scope' | 'error' | 'unknown'
type ScopeStatus = 'granted' | 'not-granted' | 'unknown'
type CharacterSkill = { skillId: number | string; activeLevel?: number; trainedLevel?: number; skillPoints?: number }
type QueueEntry = { queuePosition: number; skillId: number | string; finishedLevel: number; startDate?: DateValue; finishDate?: DateValue; levelEndSp?: number; levelStartSp?: number; trainingStartSp?: number }
type QueueRow = QueueEntry & { skill: CharacterSkill | null; progress: { currentSp: number; levelStartSp: number; levelEndSp: number; percent: number } | null; remainingSp: number | null; finishMillis: number | null; remainingMillis: number | null }
type SkillsSnapshot = { totalSp?: number; skillCount?: number; skillsStatus?: SnapshotStatus; skills?: CharacterSkill[]; queueStatus?: SnapshotStatus; queueScopeStatus?: ScopeStatus; queue?: QueueEntry[]; syncedAt?: DateValue }
type CharacterSummary = { name: string; totalSp?: number; skillCount?: number }
type SkillPrerequisite = { skillId: number; skillName: string; level: number }
type SdeSkill = { skillId: number; groupId: number; groupName?: string | null; name: string; prerequisites?: SkillPrerequisite[] }
type SkillGraphNode = { skillId: number; skillName: string; requiredLevel?: number; prerequisites: SkillGraphNode[]; status: 'known' | 'unknown' | 'cycle' }
type SdeFaction = { factionId: number; name: string; icon?: string }
type OfficialSkillPlanRequirement = { skillId: number; skillName: string; level: number }
type OfficialSkillPlanMilestone = { typeId: number; typeName: string; level: number | null }
type OfficialSkillPlan = { skillPlanId: number; careerPathId: number | null; factionId: number | null; internalName: string | null; name: string; description: string | null; milestones: OfficialSkillPlanMilestone[]; skillRequirements: OfficialSkillPlanRequirement[] }
type PlanTab = 'certified' | 'personal' | 'corporation'
type PersonalSkillPlan = { id: string; name: string; createdAt: string | null; skills: Array<{ skillId: number; targetLevel: number }> }

const sdeSkills = shipCatalog.skills as SdeSkill[]
const skillsById = new Map(sdeSkills.map((skill) => [skill.skillId, skill]))
const sdeFactions = shipCatalog.shipTreeFactions as SdeFaction[]
const sdeSkillPlans = (shipCatalog.skillPlans ?? []) as OfficialSkillPlan[]
const sdeSkillPlanSource = (shipCatalog as { skillPlanSource?: string }).skillPlanSource ?? 'https://sde.evetech.net/tranquility/latest/skillPlans.jsonl'
const personalPlansStorageKey = 'eve-career-manager.personal-skill-plans.v1'
// The SDE exposes careerPathID values but not display labels in skillPlans.
// Keep this small, source-reviewed mapping at the UI boundary; raw IDs remain in the generated data.
const officialCareerPathIds: Record<string, number> = { Explorer: 4, Industrialist: 5, Enforcer: 6, 'Soldier of Fortune': 7 }

function readPersonalSkillPlans(): PersonalSkillPlan[] {
  if (typeof localStorage === 'undefined') return []
  try {
    return normalizePersonalSkillPlans(JSON.parse(localStorage.getItem(personalPlansStorageKey) ?? 'null'))
  } catch {
    return []
  }
}

function writePersonalSkillPlans(plans: PersonalSkillPlan[]) {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(personalPlansStorageKey, JSON.stringify(plans))
}

function formatSkillPoints(value?: number): string {
  return value == null ? 'Unknown' : value.toLocaleString()
}

function factionAbbreviation(name: string): string {
  return name.split(/\s+/).map((part) => part[0]).join('').slice(0, 3).toUpperCase()
}

function formatDate(value?: DateValue): string {
  if (!value) return 'Unknown'
  const timestamp = dateValueMillis(value)
  return Number.isFinite(timestamp) ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp) : 'Unknown'
}

function formatMillisDate(value: number | null): string {
  return value == null ? 'Unknown' : formatDate(new Date(value).toISOString())
}

function formatRemainingMillis(value: number | null): string {
  if (value == null) return 'ETA unknown'
  if (value <= 0) return 'Due or complete'
  const minutes = Math.floor(value / 60000)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const rest = minutes % 60
  return `${days > 0 ? `${days}d ` : ''}${hours > 0 ? `${hours}h ` : ''}${rest}m`
}

function formatTrainingMinutes(value: number | null): string {
  if (value == null) return 'unknown'
  const days = Math.floor(value / 1440)
  const hours = Math.floor((value % 1440) / 60)
  const minutes = value % 60
  return `${days > 0 ? `${days}d ` : ''}${hours > 0 ? `${hours}h ` : ''}${minutes}m`
}

function trainingEtaLabel(estimate: ReturnType<typeof estimateTrainingPlan> | undefined): string {
  if (!estimate || estimate.status === 'complete') return ''
  if (estimate.status === 'queued') return ` · ETA ${formatTrainingMinutes(estimate.minutes)}`
  return ` · ETA unknown (${estimate.reason === 'training-rate-unvalidated' ? 'training rate unvalidated' : 'target SP unknown'})`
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

function officialPlanStatus(snapshot: SkillsSnapshot | null, requirement: OfficialSkillPlanRequirement): string {
  if (snapshot?.skillsStatus !== 'available') return 'Unknown'
  const state = getSkillState(snapshot, requirement.skillId)
  if (state?.activeLevel == null) return 'Unknown'
  return state.activeLevel >= requirement.level ? 'Met' : 'Below target'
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

function queueProgress(entry: QueueRow): string {
  if (!entry.progress) return entry.levelEndSp == null ? 'Unknown SP' : `Target ${formatSkillPoints(entry.levelEndSp)} SP`
  const remaining = entry.remainingSp == null ? 'remaining unknown' : `${formatSkillPoints(entry.remainingSp)} SP left`
  return `${Math.round(entry.progress.percent)}% · ${formatSkillPoints(entry.progress.currentSp)} / ${formatSkillPoints(entry.progress.levelEndSp)} · ${remaining}`
}

type SkillCatalogueStatus = 'trained' | 'injected' | 'missing' | 'unknown'

function LevelBoxes({ level, state }: { level?: number; state?: SkillCatalogueStatus }) {
  return <span className={`skill-level-boxes ${state ?? ''}`} aria-label={level == null ? 'Level unknown' : `Level ${level} of 5`}>{[1, 2, 3, 4, 5].map((entry) => <i className={level != null && entry <= level ? 'filled' : ''} key={entry} />)}</span>
}

function scopeStatusLabel(status?: ScopeStatus): string {
  return status === 'granted' ? 'Granted' : status === 'not-granted' ? 'Not granted' : 'Unknown'
}

function TrainingQueueRail({ snapshot }: { snapshot: SkillsSnapshot | null }) {
  const status = snapshot?.queueStatus ?? 'unknown'
  const scopeStatus = snapshot?.queueScopeStatus ?? 'unknown'
  const queue = buildCharacterQueueRows(snapshot, Date.now()) as QueueRow[]
  const summary = summarizeCharacterQueueRows(queue)
  return <aside className="skills-queue-rail" aria-label="Training Queue">
    <div className="skills-rail-heading"><div><p className="eyebrow">READ-ONLY ESI DATA</p><h2>Training Queue</h2></div><span className={'snapshot-status ' + status}>{status === 'available' ? queue.length : '—'}</span></div>
    {status === 'available' && <div className="skills-queue-summary"><div><span>Queued SP</span><strong>{summary.queuedSp == null ? 'Unknown' : formatSkillPoints(summary.queuedSp)}</strong></div><div><span>Next completion</span><strong>{formatMillisDate(summary.nextFinishMillis)}</strong></div></div>}
    {status === 'available' ? queue.length > 0 ? <div className="skills-queue-list">{queue.map((entry) => <article className={'skills-queue-item ' + (entry.queuePosition === summary.activeQueuePosition ? 'active' : '')} key={entry.queuePosition}><div className="queue-item-top"><LevelBoxes level={entry.finishedLevel} /><span>{entry.queuePosition === summary.activeQueuePosition ? 'Current / next' : `#${entry.queuePosition + 1}`}</span></div><strong>{skillName(entry.skillId)}</strong><div className="queue-item-meta"><span>Target {entry.finishedLevel}/5</span><span>{formatRemainingMillis(entry.remainingMillis)}</span></div><small>{queueProgress(entry)}</small><time dateTime={typeof entry.finishDate === 'string' ? entry.finishDate : undefined}>{formatDate(entry.finishDate)}</time></article>)}</div> : <p className="skills-empty">The latest ESI snapshot reports an empty queue.</p> : <div className="skills-queue-unavailable"><strong>{scopeStatus === 'not-granted' ? 'Queue scope not granted' : status === 'denied-scope' ? 'Queue request denied' : status === 'unavailable' ? 'Queue unavailable' : status === 'error' ? 'Queue sync failed' : 'Queue status unknown'}</strong><p>No training order or ETA is inferred. The queue remains read-only and optional.</p><small>Scope status: {scopeStatusLabel(scopeStatus)}. {scopeStatus === 'not-granted' ? 'Reauthorize EVE, then sync again.' : scopeStatus === 'granted' ? 'The scope is granted; this snapshot did not return queue data.' : 'The app cannot determine the granted scope from this snapshot.'}</small></div>}
    <div className="skills-rail-footer"><span>Queue total</span><strong>{status === 'available' ? queue.length : 'Unknown'}</strong></div>
  </aside>
}

function skillCatalogueStatus(snapshot: SkillsSnapshot | null, skill: SdeSkill): SkillCatalogueStatus {
  if (snapshot?.skillsStatus !== 'available') return 'unknown'
  const state = getSkillState(snapshot, skill.skillId)
  if (!state) return 'missing'
  return (state.trainedLevel ?? 0) > 0 ? 'trained' : 'injected'
}

function skillCatalogueStatusLabel(status: SkillCatalogueStatus): string {
  return status === 'trained' ? 'Learned' : status === 'injected' ? 'Injected · Level 0' : status === 'missing' ? 'Skill book not in snapshot' : 'Character data unavailable'
}

function SkillCatalogue({ snapshot }: { snapshot: SkillsSnapshot | null }) {
  const groups = useMemo(() => [...new Map(sdeSkills.map((skill) => [skill.groupId, sdeSkills.filter((candidate) => candidate.groupId === skill.groupId)])).entries()].sort((left, right) => (left[1][0]?.groupName ?? '').localeCompare(right[1][0]?.groupName ?? '') || left[0] - right[0]), [])
  const [selectedGroup, setSelectedGroup] = useState(() => groups[0]?.[0] ?? 0)
  const [selectedSkillId, setSelectedSkillId] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const selectedEntries = groups.find(([groupId]) => groupId === selectedGroup)?.[1] ?? []
  const selectedGroupName = selectedEntries[0]?.groupName ?? `SDE group ${selectedGroup}`
  const normalizedSearch = search.trim().toLowerCase()
  const filteredSkills = selectedEntries.filter((skill) => !normalizedSearch || skill.name.toLowerCase().includes(normalizedSearch))
  const selectedSkill = sdeSkills.find((skill) => skill.skillId === selectedSkillId)
  const selectedGraph = selectedSkill ? buildSkillPrerequisiteGraph(selectedSkill.skillId, sdeSkills) as SkillGraphNode : null
  const trainedCount = snapshot?.skillsStatus === 'available' ? selectedEntries.filter((skill) => (getSkillState(snapshot, skill.skillId)?.trainedLevel ?? 0) > 0).length : null
  const trainedSp = snapshot?.skillsStatus === 'available' ? selectedEntries.reduce((total, skill) => total + (getSkillState(snapshot, skill.skillId)?.skillPoints ?? 0), 0) : null
  return <div className="skills-catalogue-layout">
    <section className="skills-catalogue-main"><div className="skills-catalogue-heading"><div><p className="eyebrow">SKILL CATALOGUE</p><h3>Skills</h3><span>{formatSkillPoints(snapshot?.totalSp)} total skill points</span></div><div className="skills-catalogue-toolbar"><label>Skill group<select aria-label="Skill group filter" value={selectedGroup} onChange={(event) => { setSelectedGroup(Number(event.target.value)); setSelectedSkillId(null) }}>{groups.map(([groupId, entries]) => <option value={groupId} key={groupId}>{entries[0]?.groupName ?? `SDE group ${groupId}`}</option>)}</select></label><label>Search<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search skills…" /></label></div></div><div className="skills-group-grid" aria-label="Skill groups">{groups.map(([groupId, entries]) => { const groupName = entries[0]?.groupName ?? `SDE group ${groupId}`; const groupTrained = snapshot?.skillsStatus === 'available' ? entries.filter((skill) => (getSkillState(snapshot, skill.skillId)?.trainedLevel ?? 0) > 0).length : null; return <button type="button" className={'skills-group-card ' + (selectedGroup === groupId ? 'selected' : '')} key={groupId} onClick={() => { setSelectedGroup(groupId); setSelectedSkillId(null) }}><span className="skill-group-icon" aria-hidden="true">◈</span><span className="skill-group-name">{groupName}</span><b>{groupTrained == null ? '—' : groupTrained}</b><small>{entries.length} skills</small></button> })}</div><div className="skills-selected-group-heading"><div><p className="eyebrow">SELECTED GROUP</p><h3>{selectedGroupName}</h3></div><span>{trainedCount == null ? 'Training unknown' : `${trainedCount}/${selectedEntries.length} trained · ${formatSkillPoints(trainedSp ?? 0)} SP`}</span></div><p className="source-note">Skill names, groups and prerequisite edges come from the pinned CCP SDE registry. Character levels and skill points come only from the private ESI snapshot. A missing entry is shown as “Skill book not in snapshot”; it is not treated as a confirmed in-game purchase.</p><div className="skills-skill-grid" role="list">{filteredSkills.map((skill) => { const state = getSkillState(snapshot, skill.skillId); const status = skillCatalogueStatus(snapshot, skill); const trained = snapshot?.skillsStatus === 'available' ? state?.trainedLevel : undefined; return <article className={'catalogue-skill ' + status + (selectedSkillId === skill.skillId ? ' selected' : '')} key={skill.skillId} role="listitem"><div className="catalogue-skill-levels"><LevelBoxes level={trained} state={status} /><div className="catalogue-skill-name"><strong>{skill.name}</strong><small>{status === 'unknown' ? 'Character state unavailable' : `Current level ${levelLabel(trained)}/5`} · {formatSkillPoints(state?.skillPoints)} SP</small></div></div><div className="catalogue-skill-state"><span className={'skill-state-icon ' + status} aria-label={skillCatalogueStatusLabel(status)}>{status === 'trained' ? '✓' : status === 'injected' ? '+' : status === 'missing' ? '▣' : '?'}</span><small>{skillCatalogueStatusLabel(status)}</small></div><button type="button" className="skill-detail-button" onClick={() => setSelectedSkillId(skill.skillId)}>{selectedSkillId === skill.skillId ? 'Selected' : 'Prerequisites'}</button></article> })}{filteredSkills.length === 0 && <p className="skills-empty">No skills match this search.</p>}</div>{selectedGraph && <section className="skill-prerequisite-panel" aria-label="Skill prerequisites"><div className="section-heading"><div><p className="eyebrow">OFFICIAL SDE REQUIREMENTS</p><h3>{selectedSkill?.name} prerequisite graph</h3></div><button type="button" className="text-button" onClick={() => setSelectedSkillId(null)}>Close</button></div><p className="source-note">Direct and transitive skill prerequisites from SDE Dogma attributes. This is not a character training plan.</p><ul className="skill-prerequisite-tree"><SkillPrerequisiteTree node={selectedGraph} snapshot={snapshot} /></ul></section>}</section>
  </div>
}

function OfficialSkillPlans({ snapshot, career, factionId }: { snapshot: SkillsSnapshot | null; career: string; factionId: string }) {
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null)
  const careerPathId = officialCareerPathIds[career]
  const filteredPlans = sdeSkillPlans.filter((plan) => {
    if (career === 'AIR / Other' && plan.careerPathId != null) return false
    if (careerPathId != null && plan.careerPathId !== careerPathId) return false
    return factionId === 'all' || String(plan.factionId) === factionId
  })
  const selectedPlan = filteredPlans.find((plan) => plan.skillPlanId === selectedPlanId) ?? filteredPlans[0]
  const factionName = (plan: OfficialSkillPlan) => plan.factionId == null ? 'All factions' : sdeFactions.find((entry) => entry.factionId === plan.factionId)?.name ?? `Faction ${plan.factionId}`
  return <div className="official-plans-content">
    <p className="source-note"><strong>Official SDE plans.</strong> These are read-only public records from the pinned CCP Static Data Export. Career paths and faction IDs are source fields; they are not character eligibility or training-queue claims. <a href={sdeSkillPlanSource} target="_blank" rel="noreferrer">View pinned source ↗</a></p>
    {filteredPlans.length === 0 ? <div className="skills-plan-empty"><span className="skills-plan-icon">◈</span><h3>No official plans match this filter.</h3><p>Try All factions or another career path. A missing plan is not evidence that the career or faction has no in-game plan.</p></div> : <div className="official-plan-layout">
      <div className="official-plan-list" aria-label="Official skill plans">{filteredPlans.map((plan) => <button type="button" className={selectedPlan?.skillPlanId === plan.skillPlanId ? 'selected' : ''} key={plan.skillPlanId} onClick={() => setSelectedPlanId(plan.skillPlanId)}><strong>{plan.name}</strong><span>{factionName(plan)} · {plan.skillRequirements.length} skills</span></button>)}</div>
      {selectedPlan && <section className="official-plan-detail" aria-label="Official skill plan details"><div className="section-heading"><div><p className="eyebrow">OFFICIAL CCP SDE · PLAN #{selectedPlan.skillPlanId}</p><h3>{selectedPlan.name}</h3></div><span className="source-pill">Read-only</span></div><p className="official-plan-meta">{factionName(selectedPlan)} · {selectedPlan.skillRequirements.length} required skills · {selectedPlan.milestones.length} milestones</p>{selectedPlan.description && <p className="source-note">{selectedPlan.description}</p>}<h4>Skill requirements</h4><div className="official-plan-requirements">{selectedPlan.skillRequirements.map((requirement) => { const state = getSkillState(snapshot, requirement.skillId); const active = snapshot?.skillsStatus === 'available' ? state?.activeLevel : undefined; const trained = snapshot?.skillsStatus === 'available' ? state?.trainedLevel : undefined; return <div className="official-plan-requirement" key={`${selectedPlan.skillPlanId}-${requirement.skillId}`}><div><strong>{requirement.skillName}</strong><small>Target level {requirement.level}/5 · {officialPlanStatus(snapshot, requirement)}</small></div><span>Active {levelLabel(active)}/5</span><span>Trained {levelLabel(trained)}/5</span></div> })}</div><h4>Milestones</h4><ul className="official-plan-milestones">{selectedPlan.milestones.map((milestone, index) => <li key={`${selectedPlan.skillPlanId}-${milestone.typeId}-${index}`}><strong>{milestone.typeName}</strong><span>{milestone.level == null ? 'Level not specified by SDE' : `Level ${milestone.level}`}</span></li>)}</ul><p className="source-note">Character skill state is private ESI snapshot data. No plan skill is treated as zero, can-fly, or queued when the snapshot does not provide a matching level.</p></section>}
    </div>}
  </div>
}

function SkillPlans({ snapshot }: { snapshot: SkillsSnapshot | null }) {
  const [tab, setTab] = useState<PlanTab>('certified')
  const [career, setCareer] = useState('Explorer')
  const [factionId, setFactionId] = useState('all')
  const [personalPlans, setPersonalPlans] = useState<PersonalSkillPlan[]>(readPersonalSkillPlans)
  const [selectedPlanId, setSelectedPlanId] = useState('')
  const [draftPlanName, setDraftPlanName] = useState('')
  const [newSkillId, setNewSkillId] = useState(String(sdeSkills[0]?.skillId ?? ''))
  const [newSkillLevel, setNewSkillLevel] = useState('5')
  const labels: Record<PlanTab, string> = { certified: 'Certified Plans', personal: 'Personal Plans', corporation: 'Corporate Plans' }
  const selectedPlan = personalPlans.find((plan) => plan.id === selectedPlanId) ?? personalPlans[0]
  const expandedPlan = selectedPlan ? expandPersonalSkillPlan(selectedPlan, sdeSkills) : []
  const selectedPlanStates = selectedPlan ? personalPlanSkillStates(selectedPlan, snapshot?.skills ?? [], snapshot?.queue ?? [], snapshot?.skillsStatus === 'available', snapshot?.queueStatus === 'available') : []
  const trainingEstimates = new Map(selectedPlanStates.map((entry) => [entry.skillId, estimateTrainingPlan({
    skillId: entry.skillId,
    targetLevel: entry.targetLevel,
    currentLevel: entry.currentLevel,
    queueEntry: snapshot?.queue?.find((candidate) => Number(candidate.skillId) === entry.skillId),
    queueAvailable: snapshot?.queueStatus === 'available',
  })]))
  const planSummary = summarizePersonalPlanStates(selectedPlanStates)

  function savePlans(nextPlans: PersonalSkillPlan[]) {
    setPersonalPlans(nextPlans)
    writePersonalSkillPlans(nextPlans)
  }

  function createPlan() {
    if (!draftPlanName.trim()) return
    const plan = createPersonalSkillPlan(draftPlanName)
    savePlans([...personalPlans, plan])
    setSelectedPlanId(plan.id)
    setDraftPlanName('')
  }

  function addSkill() {
    if (!selectedPlan) return
    const updated = addSkillToPersonalPlan(selectedPlan, Number(newSkillId), Number(newSkillLevel))
    savePlans(personalPlans.map((plan) => plan.id === updated.id ? updated : plan))
  }

  function removeSkill(skillId: number) {
    if (!selectedPlan) return
    const updated = removeSkillFromPersonalPlan(selectedPlan, skillId)
    savePlans(personalPlans.map((plan) => plan.id === updated.id ? updated : plan))
  }

  function deletePlan(planId: string) {
    const nextPlans = personalPlans.filter((plan) => plan.id !== planId)
    savePlans(nextPlans)
    if (selectedPlanId === planId) setSelectedPlanId(nextPlans[0]?.id ?? '')
  }

  const planContent = tab === 'certified'
    ? <OfficialSkillPlans snapshot={snapshot} career={career} factionId={factionId} />
    : tab === 'corporation'
      ? <div className="skills-plan-empty"><span className="skills-plan-icon">◈</span><h3>Corporation plans are not connected to this owner-only app.</h3><p>Corporation plans are a future source integration, not a fabricated local list.</p></div>
      : <div className="personal-plans-content"><div className="personal-plan-create"><label>New personal plan<input aria-label="New personal plan name" value={draftPlanName} onChange={(event) => setDraftPlanName(event.target.value)} placeholder="e.g. Exploration frigate" maxLength={80} /></label><button type="button" className="character-action" onClick={createPlan}>Create personal plan</button></div><p className="source-note">Personal plans are stored in this browser only. They contain SDE skill IDs and target levels; they do not upload character data or claim official AIR/faction content.</p>{personalPlans.length === 0 ? <div className="skills-plan-empty"><span className="skills-plan-icon">◈</span><h3>No personal skill plans have been created.</h3><p>Create a private plan, then add SDE skills and target levels.</p></div> : <div className="personal-plan-layout"><aside className="personal-plan-list" aria-label="Personal plans">{personalPlans.map((plan) => { const progress = personalPlanProgress(plan, snapshot?.skills ?? [], snapshot?.skillsStatus === 'available'); return <button type="button" className={selectedPlan?.id === plan.id ? 'selected' : ''} key={plan.id} onClick={() => setSelectedPlanId(plan.id)}><strong>{plan.name}</strong><span>{progress.completed == null ? 'Progress unknown' : `${progress.completed}/${progress.total} complete`}</span></button> })}</aside>{selectedPlan && <section className="personal-plan-detail"><div className="section-heading"><div><p className="eyebrow">BROWSER-LOCAL PLAN</p><h3>{selectedPlan.name}</h3></div><button type="button" className="text-button" onClick={() => deletePlan(selectedPlan.id)}>Delete plan</button></div><div className="personal-plan-summary"><div><span>Targets</span><strong>{planSummary.total}</strong></div><div><span>Complete</span><strong>{planSummary.complete}</strong></div><div><span>Queued</span><strong>{planSummary.queued}</strong></div><div><span>Unknown</span><strong>{planSummary.progressUnknown + planSummary.queueUnknown}</strong></div></div><div className="personal-plan-add"><label>Add skill<select aria-label="Add skill to personal plan" value={newSkillId} onChange={(event) => setNewSkillId(event.target.value)}>{sdeSkills.map((skill) => <option value={skill.skillId} key={skill.skillId}>{skill.name}</option>)}</select></label><label>Target level<select aria-label="Target skill level" value={newSkillLevel} onChange={(event) => setNewSkillLevel(event.target.value)}>{[1, 2, 3, 4, 5].map((level) => <option value={level} key={level}>{level}</option>)}</select></label><button type="button" className="character-action" onClick={addSkill}>Add skill</button></div>{selectedPlan.skills.length === 0 ? <p className="skills-empty">No skills in this plan yet.</p> : <><div className="personal-plan-skills">{selectedPlanStates.map((entry) => { const status = entry.complete == null ? 'Progress unknown' : entry.complete ? 'Complete' : entry.queueStatus === 'queued' ? `Queued #${(entry.queuePosition ?? 0) + 1}` : entry.queueStatus === 'unknown' ? 'Queue status unknown' : 'Not queued'; const finish = entry.finishDate ? ` · finishes ${formatDate(entry.finishDate)}` : ''; const eta = trainingEtaLabel(trainingEstimates.get(entry.skillId)); return <div className="personal-plan-skill" key={entry.skillId}><div><strong>{skillName(entry.skillId)}</strong><small>Target {entry.targetLevel}/5 · Current {entry.currentLevel == null ? 'unknown' : `${entry.currentLevel}/5`} · {status}{finish}{eta}</small></div><button type="button" className="text-button" onClick={() => removeSkill(entry.skillId)}>Remove</button></div> })}</div><section className="personal-plan-order" aria-label="Deterministic training order"><div className="section-heading"><h4>Training order preview</h4><span className="source-pill">{expandedPlan.length} targets</span></div><p className="source-note">Direct SDE prerequisites are expanded and shared targets are merged at the highest required level. Queue ETAs use ESI finish timestamps; unqueued time remains unknown until target SP, attributes and clone policy are validated.</p><ol>{expandedPlan.map((entry) => { const state = getSkillState(snapshot, entry.skillId); const current = snapshot?.skillsStatus === 'available' ? state?.trainedLevel ?? 0 : null; const status = entry.status === 'unknown' ? 'Unknown SDE skill' : entry.status === 'cycle' ? 'SDE prerequisite cycle' : entry.source === 'prerequisite' ? 'Prerequisite' : 'Plan target'; return <li key={`${entry.skillId}-${entry.source}`}><div><strong>{entry.skillName}</strong><small>Target {entry.targetLevel}/5 · Current {current == null ? 'unknown' : `${current}/5`} · {status}</small></div></li> })}</ol></section></>}</section>}</div>}</div>
  const careerOptions: Array<{ label: string; value: string }> = [
    { label: 'Explorer', value: 'Explorer' },
    { label: 'Enforcer', value: 'Enforcer' },
    { label: 'Industrialist', value: 'Industrialist' },
    { label: 'Soldier', value: 'Soldier of Fortune' },
  ]
  return <section className="skills-plans"><div className="skills-tabs" role="tablist" aria-label="Skill plan type">{(['certified', 'personal', 'corporation'] as PlanTab[]).map((entry) => <button type="button" role="tab" aria-selected={tab === entry} className={tab === entry ? 'active' : ''} key={entry} onClick={() => setTab(entry)}>{labels[entry]}</button>)}</div>{tab === 'certified' && <><div className="skills-plan-career-tabs" role="tablist" aria-label="Career plan family"><span>Career</span>{careerOptions.map((entry) => <button type="button" role="tab" aria-selected={career === entry.value} className={career === entry.value ? 'active' : ''} key={entry.value} onClick={() => setCareer(entry.value)}>{entry.label}</button>)}</div><div className="skills-plan-faction-tabs" role="tablist" aria-label="Faction plan context"><span>Faction</span><button type="button" role="tab" aria-selected={factionId === 'all'} className={factionId === 'all' ? 'active' : ''} aria-label="All factions" title="All factions" onClick={() => setFactionId('all')}><span className="skill-faction-icon" aria-hidden="true">◉</span><small>All</small></button>{sdeFactions.map((entry) => <button type="button" role="tab" aria-selected={String(entry.factionId) === factionId} className={String(entry.factionId) === factionId ? 'active' : ''} aria-label={entry.name} title={entry.name} key={entry.factionId} onClick={() => setFactionId(String(entry.factionId))}><span className="skill-faction-icon" aria-hidden="true">{factionAbbreviation(entry.name)}</span><small>{entry.name}</small></button>)}</div></>}{planContent}</section>
}

export function SkillsWorkspace({ character, snapshot }: { character?: CharacterSummary; snapshot: SkillsSnapshot | null }) {
  const [view, setView] = useState<'catalogue' | 'plans'>('plans')
  const skillsStatus = snapshot?.skillsStatus ?? 'unknown'
  const skillCount = snapshot?.skillCount ?? character?.skillCount
  const totalSp = snapshot?.totalSp ?? character?.totalSp
  return <section className="panel skills-workspace" aria-label="Character skills workspace">
    <div className="section-heading"><div><p className="eyebrow">PERSONAL SKILLS REFERENCE</p><h2>{character?.name ? `${character.name}'s skills` : 'Skills workspace'}</h2></div><span className="source-pill">SDE catalogue · ESI read-only</span></div>
    <div className="skills-summary"><div><span>Total skill points</span><strong>{formatSkillPoints(totalSp)}</strong></div><div><span>Skills in snapshot</span><strong>{skillCount ?? 'Unknown'}</strong></div><div><span>Snapshot status</span><strong className={'snapshot-status ' + skillsStatus}>{skillsStatus === 'available' ? 'Available' : skillsStatus === 'unknown' ? 'Unknown' : skillsStatus}</strong></div><div><span>Last sync</span><strong>{formatDate(snapshot?.syncedAt)}</strong></div></div>
    <div className="skills-workspace-tabs" role="tablist" aria-label="Skills views"><button type="button" role="tab" aria-selected={view === 'plans'} className={view === 'plans' ? 'active' : ''} onClick={() => setView('plans')}>Skill Plans</button><button type="button" role="tab" aria-selected={view === 'catalogue'} className={view === 'catalogue' ? 'active' : ''} onClick={() => setView('catalogue')}>Skill Catalogue</button></div>
    <div className="skills-workspace-grid">{view === 'catalogue' ? <SkillCatalogue snapshot={snapshot} /> : <SkillPlans snapshot={snapshot} />}<TrainingQueueRail snapshot={snapshot} /></div>
  </section>
}
