import { useEffect, useMemo, useState } from 'react'
import officialActivityCatalog from '../data/curated/academy-activities.json'
import shipActivityCatalog from '../data/curated/ship-activity-guidance.json'
import shipCatalog from '../data/generated/ship-catalog.json'

type ActivityMode = 'solo' | 'group'
type ActivityBonus = { text: string }
type ActivitySkillBonus = { skillName: string; bonuses: ActivityBonus[] }
type ActivityShip = { typeId: number; name: string; faction: string; group: string; techLevel: number | null; roleBonuses: ActivityBonus[]; miscBonuses: ActivityBonus[]; skillBonuses: ActivitySkillBonus[] }
type ActivitySource = { label: string; kind: string; url: string }
type ActivityIncomeBreakdown = { label: string; estimate: string; notes: string }
type ActivityIncomeEvidence = { label: string; summary: string; breakdown: ActivityIncomeBreakdown[]; caveats: string[]; sources: ActivitySource[] }
type ActivityTier = { label: 'Tier I' | 'Tier II' | 'Tier III'; purpose: string; shipNames: string[] }
type ActivityShipGuidance = { activityId: string; contexts: ActivityMode[]; tiersByContext: Partial<Record<ActivityMode, ActivityTier['label'][]>>; role: string; pros: string[]; cons: string[]; sourceUrls: string[]; evidence: { kind: string; note: string } }
type ShipActivityRecord = { typeId: number; shipName: string; activityStatus: 'curated' | 'unknown'; activities: ActivityShipGuidance[] }
type ActivityModeGuide = { description: string; fitDirection: string; tiers: ActivityTier[] }
type ActivityFitModuleRole = { slot: string; role: string; examples: string[] }
type ActivityFitTemplate = { id: string; activityId: string; contexts: ActivityMode[]; stage: string; title: string; shipNames: string[]; shipClasses: string[]; purpose: string; moduleRoles: ActivityFitModuleRole[]; tradeoffs: string[]; sources: ActivitySource[]; evidence: { kind: string; note: string } }
type ActivityGuide = {
  id: string
  career: string
  label: string
  profile: string
  exposure: string
  summary: string
  howItWorks: string
  sessionLoop: string[]
  valueModel: string
  incomeEvidence?: ActivityIncomeEvidence
  decisionFactors: string[]
  requirements: string[]
  watchOutFor: string[]
  pros: string[]
  cons: string[]
  standing: { status: 'gate' | 'not-documented'; label: string }
  progression: string
  skills: string
  modes: Record<ActivityMode, ActivityModeGuide>
  sources: ActivitySource[]
}

const activityGuides = shipActivityCatalog.activities as ActivityGuide[]
const fittingGuidance = shipActivityCatalog.fittingGuidance as ActivityFitTemplate[]
const officialActivities = officialActivityCatalog.entries as Array<{ id: string; career: string; label: string; sourceUrl: string }>
const activityShips = shipCatalog.ships as ActivityShip[]
const activityShipsByName = new Map(activityShips.map((ship) => [ship.name, ship]))
const shipActivityByTypeId = new Map((shipActivityCatalog.ships as ShipActivityRecord[]).map((entry) => [entry.typeId, entry]))
const careerOptions = ['All careers', 'Explorer', 'Industrialist', 'Enforcer', 'Soldier of Fortune']

function formatSourceKind(kind: string): string {
  return kind === 'official-support' ? 'Official support' : kind === 'official-academy' ? 'Official Academy' : kind === 'official-news' ? 'Official news' : kind === 'community' ? 'Community source' : kind
}

function formatFitStage(stage: string): string {
  return stage.replace(/-/g, ' ')
}

function ActivityList({ title, entries }: { title: string; entries: string[] }) {
  return <div className="activity-detail-block"><h3>{title}</h3><ul className="activity-detail-list">{entries.map((entry) => <li key={entry}>{entry}</li>)}</ul></div>
}

function sdeBonusLines(ship: ActivityShip): string[] {
  const fixed = ship.roleBonuses.map((bonus) => `Role: ${bonus.text}`)
  const capabilities = ship.miscBonuses.map((bonus) => `Capability: ${bonus.text}`)
  const perLevel = ship.skillBonuses.flatMap((skill) => skill.bonuses.map((bonus) => `${skill.skillName} per level: ${bonus.text}`))
  return [...fixed, ...capabilities, ...perLevel]
}

export function ActivityBrowser({ onOpenShip, onChangeView }: { onOpenShip: (shipId: number) => void; onChangeView: (view: 'characters' | 'fittings' | 'skills' | 'ships') => void }) {
  const [career, setCareer] = useState('All careers')
  const [mode, setMode] = useState<ActivityMode>('solo')
  const [selectedId, setSelectedId] = useState(() => new URLSearchParams(window.location.search).get('activity') ?? activityGuides[0]?.id ?? '')
  const visibleActivities = useMemo(() => activityGuides.filter((entry) => career === 'All careers' || entry.career === career), [career])
  const selected = visibleActivities.find((entry) => entry.id === selectedId) ?? visibleActivities[0] ?? null
  const modeGuide = selected?.modes[mode]
  const fittingPatterns = fittingGuidance.filter((entry) => entry.activityId === selected?.id && entry.contexts.includes(mode))

  useEffect(() => {
    const url = new URL(window.location.href)
    if (selected?.id) url.searchParams.set('activity', selected.id)
    else url.searchParams.delete('activity')
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  }, [selected?.id])

  return <section className="panel activity-advisor" aria-label="Careers and activities">
    <div className="section-heading"><div><p className="eyebrow">SOURCE-BACKED ACTIVITY PLANNER</p><h2>Careers &amp; Activities</h2></div><span className="source-pill">{activityGuides.length} planning guides</span></div>
    <p className="source-note">Start with the activity, then decide whether the character is working solo or with a group. The page shows fit direction and hulls to compare, not a universal “best ship” claim. Character-specific readiness remains unknown until the relevant snapshot evidence exists.</p>
    <div className="activity-advisor-toolbar">
      <label>Career<select value={career} onChange={(event) => setCareer(event.target.value)}>{careerOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
      <div className="activity-mode-control"><span>Operating context</span><div className="activity-mode-switch" role="group" aria-label="Operating context"><button type="button" className={mode === 'solo' ? 'active' : ''} aria-pressed={mode === 'solo'} onClick={() => setMode('solo')}>Solo</button><button type="button" className={mode === 'group' ? 'active' : ''} aria-pressed={mode === 'group'} onClick={() => setMode('group')}>With a group</button></div></div>
    </div>
    <div className="activity-advisor-layout">
      <aside className="activity-guide-list" aria-label="Activity guides">
        <div className="activity-list-heading"><span>Activities</span><strong>{visibleActivities.length} guides</strong></div>
        {visibleActivities.map((entry) => <button type="button" className={'activity-guide-card ' + (selected?.id === entry.id ? 'selected' : '')} aria-pressed={selected?.id === entry.id} key={entry.id} onClick={() => setSelectedId(entry.id)}><span>{entry.career}</span><strong>{entry.label}</strong><small>{entry.summary}</small><em>{entry.profile} · {entry.exposure}</em></button>)}
      </aside>
      {selected && modeGuide && <article className="activity-guide-detail">
        <header className="activity-guide-heading"><div><p className="eyebrow">{selected.career.toUpperCase()} · {selected.profile.toUpperCase()}</p><h3>{selected.label}</h3><p>{selected.summary}</p></div><span className="status unknown">Readiness unknown</span></header>
        <div className="activity-context-card"><div><span>Current context</span><strong>{mode === 'solo' ? 'Solo operation' : 'Group operation'}</strong></div><p>{modeGuide.description}</p><strong className="activity-fit-direction">Fit direction: {modeGuide.fitDirection}</strong></div>
        <section className="activity-detail-block activity-fit-patterns"><h3>Source-backed fitting patterns</h3><p className="detail-muted">These are reusable fitting directions compiled from the linked sources. They are not EFT payloads, not character-validated fits, and not a substitute for checking current SDE fitting resources, module prerequisites, weather, site damage or fleet doctrine.</p><div className="activity-fit-pattern-grid">{fittingPatterns.length > 0 ? fittingPatterns.map((pattern) => <article className="activity-fit-pattern" key={pattern.id}><div className="activity-fit-pattern-heading"><div><span>{formatFitStage(pattern.stage)}</span><h4>{pattern.title}</h4></div><em>{pattern.evidence.kind}</em></div><p>{pattern.purpose}</p><div className="activity-fit-hulls"><strong>Hull context</strong><div>{pattern.shipNames.map((name) => activityShipsByName.get(name)).filter((ship): ship is ActivityShip => Boolean(ship)).map((ship) => <button type="button" key={ship.typeId} onClick={() => onOpenShip(ship.typeId)}>{ship.name}</button>)}{pattern.shipClasses.map((shipClass) => <span key={shipClass}>{shipClass}</span>)}</div></div><div className="activity-fit-module-grid">{pattern.moduleRoles.map((role) => <div key={`${pattern.id}-${role.slot}`}><strong>{role.slot}: {role.role}</strong><span>{role.examples.join(' · ')}</span></div>)}</div><div className="activity-fit-tradeoffs"><strong>Trade-offs</strong><ul>{pattern.tradeoffs.map((tradeoff) => <li key={tradeoff}>{tradeoff}</li>)}</ul></div><details className="activity-fit-evidence"><summary>Fit evidence</summary><p>{pattern.evidence.note}</p><div className="activity-source-list">{pattern.sources.map((source) => <a href={source.url} target="_blank" rel="noreferrer" key={source.url}><strong>{source.label}</strong><span>{formatSourceKind(source.kind)} ↗</span></a>)}</div></details></article>) : <p className="unknown">No fitting pattern has been reviewed for this context yet.</p>}</div></section>
        <div className="activity-detail-grid"><ActivityList title="What you do" entries={[selected.howItWorks]} /><ActivityList title="Session loop" entries={selected.sessionLoop} /></div>
        <div className="activity-detail-grid"><ActivityList title="Requirements" entries={selected.requirements} /><div className="activity-detail-block"><h3>Value and decision factors</h3><p>{selected.valueModel}</p><ul className="activity-detail-list">{selected.decisionFactors.map((entry) => <li key={entry}>{entry}</li>)}</ul></div></div>
        {selected.incomeEvidence && <section className="activity-detail-block activity-income-evidence"><h3>Income evidence and variability</h3><p className="activity-income-label">{selected.incomeEvidence.label}</p><p>{selected.incomeEvidence.summary}</p><div className="activity-income-table-wrap"><table className="activity-income-table"><thead><tr><th scope="col">Site or resource</th><th scope="col">Estimate</th><th scope="col">What changes it</th></tr></thead><tbody>{selected.incomeEvidence.breakdown.map((row) => <tr key={row.label}><th scope="row">{row.label}</th><td>{row.estimate}</td><td>{row.notes}</td></tr>)}</tbody></table></div><h4>Caveats</h4><ul className="activity-detail-list">{selected.incomeEvidence.caveats.map((entry) => <li key={entry}>{entry}</li>)}</ul><div className="activity-income-sources"><strong>Evidence links</strong><div className="activity-source-list">{selected.incomeEvidence.sources.map((source) => <a href={source.url} target="_blank" rel="noreferrer" key={source.url}><strong>{source.label}</strong><span>{formatSourceKind(source.kind)} ↗</span></a>)}</div></div></section>}
        <div className="activity-detail-grid"><ActivityList title="Watch out for" entries={selected.watchOutFor} /><div className="activity-detail-block"><h3>Standing gate</h3><p className="activity-gate">{selected.standing.label}</p><small>Missing standings data stays unknown; it is never treated as zero or ready.</small></div></div>
        <div className="activity-detail-grid"><ActivityList title="Pros" entries={selected.pros} /><ActivityList title="Trade-offs" entries={selected.cons} /></div>
        <section className="activity-detail-block"><h3>Ships to compare for this context</h3><p className="detail-muted">These are curated progression candidates from the SDE catalogue, not an official ranking or universal best-ship list. Tier I, II and III describe increasing investment or specialization; the actual SDE tech level and role bonuses are shown on each hull.</p><div className="activity-tier-list">{modeGuide.tiers.map((tier) => <section className="activity-tier" key={tier.label}><div className="activity-tier-heading"><h4>{tier.label}</h4><span>{tier.purpose}</span></div><div className="activity-related-ships">{tier.shipNames.map((name) => activityShipsByName.get(name)).filter((ship): ship is ActivityShip => Boolean(ship)).map((ship) => { const guidance = shipActivityByTypeId.get(ship.typeId)?.activities.find((entry) => entry.activityId === selected.id && entry.contexts.includes(mode)); const bonuses = sdeBonusLines(ship); return <article className="activity-ship-card" key={ship.typeId}><div className="activity-ship-card-heading"><div><strong>{ship.name}</strong><span>{ship.faction} · {ship.group} · Tech {ship.techLevel ?? 'Unknown'}</span></div><button type="button" onClick={() => onOpenShip(ship.typeId)}>Open ship details</button></div><p className="activity-ship-role">{guidance?.role ?? 'Activity guidance unknown'}</p><div className="activity-ship-card-section"><strong>SDE role bonuses and capabilities</strong><ul>{bonuses.length > 0 ? bonuses.map((bonus) => <li key={bonus}>{bonus}</li>) : <li>No SDE bonus records</li>}</ul></div>{guidance && <div className="activity-ship-tradeoffs"><div><strong>Pros</strong><ul>{guidance.pros.map((entry) => <li key={entry}>{entry}</li>)}</ul></div><div><strong>Cons</strong><ul>{guidance.cons.map((entry) => <li key={entry}>{entry}</li>)}</ul></div></div>}</article> })}</div></section>)}</div></section>
        <section className="activity-detail-block"><h3>Progression and linked workspaces</h3><p>{selected.progression}</p><p><strong>Skill focus:</strong> {selected.skills}</p><div className="activity-link-row"><button type="button" onClick={() => onChangeView('skills')}>Open Skills workspace</button><button type="button" onClick={() => onChangeView('fittings')}>Open Fittings</button><button type="button" onClick={() => onChangeView('characters')}>Check character snapshot</button></div></section>
        <section className="activity-detail-block"><h3>Sources</h3><div className="activity-source-list">{selected.sources.map((source) => <a href={source.url} target="_blank" rel="noreferrer" key={source.url}><strong>{source.label}</strong><span>{formatSourceKind(source.kind)} ↗</span></a>)}</div></section>
      </article>}
    </div>
    <details className="official-activity-index"><summary>Official Academy activity index</summary><p className="detail-muted">These source links preserve the broader official career catalog. The planning guides above add solo/group context without changing the official labels.</p><div className="official-activity-links">{officialActivities.map((entry) => <a href={entry.sourceUrl} target="_blank" rel="noreferrer" key={entry.id}><span>{entry.career}</span><strong>{entry.label}</strong></a>)}</div></details>
  </section>
}
