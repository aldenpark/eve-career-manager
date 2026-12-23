# UI design — accepted direction

Responsive desktop-first browser app (not an imitation of the proprietary EVE client). Dark blue/charcoal surfaces, muted blue accent, high-contrast text, compact but readable tables, obvious selected states. No decorative badges or synthetic statistics. Ship images optional with verified rights and lazy loading. Use a distinctive original design, with official terminology and ship hierarchy.

## Navigation and routes
- Dashboard / (active character and sync timestamp, four careers, recent activity/plan, actionable missing skills)
- Characters /characters (overview, trained/active skills, SP, attributes, skill queue, connect/switch/delete)
- Careers /careers/{career}/{activity?} (official activities and fit links; supplemental labels)
- Ships /ships/tree, /ships (browser), /ships/{typeId}, /ships/compare, /ships?activity=…
- Ship Bonus Encyclopedia /bonuses, /bonuses/{bonusId}
- Fittings /fits (Official / Community / Personal), /fits/{fitId}
- Skill Planner /plans
- Reference Documents /reference (Doc/Sheet links, update status)
- Settings /settings (account, clone status, private script link, last data update, sync settings, privacy)

## Primary screen: ship browser

```text
┌ EVE Career Manager ─────────────────────────────┬ Character ▼ | Last sync ┐
│ Dashboard         │ Ship browser                                            │
│ Characters        │ Search SDE ship names and trait text…                  │
│ Careers           │ Career [All ▾]                                           │
│   Explorer        │ Ship Tree [All ▾]  Group [All ▾]  Tech [All ▾]          │
│   Industrialist   │ Faction [All ▾]                                      │
│   Enforcer        │ [ ] Only ships I can fly                               │
│   Soldier of F.   │ 7 matching ships                         Reset filters │
│ Ships             │                                                         │
│   Ship Tree       │ 2 matching ships      Sort ▾        Reset filters     │
│   Ship Browser    │ ┌ Heron     Frigate / T1         Can fly ───────────┐  │
│   Compare         │ │ Probe strength · Hacking virus · Salvage         │  │
│ Bonus Encyclopedia│ │ Explorer • Relic / Data / Scanning                │  │
│ Fittings          │ │ Why it matches: both required bonuses             │  │
│ Skill Planner     │ │ Fixed role / Current skill / Max   [Details] [+] │  │
│ Reference Docs    │ └───────────────────────────────────────────────────┘  │
│ Settings          │ ┌ Buzzard  Frigate / Covert Ops    Missing skills ──┐ │
│                   │ │ Probe and hacking bonuses • Covert capability    │  │
│                   │ └────────────────────────────────────────────────────┘  │
└───────────────────┴─────────────────────────────────────────────────────────┘
```
Conceptual layout only; sample hulls and eligibility are illustrative, not verified character facts (enabling "Can fly" excludes the ineligible card). On desktop use filter toolbar + expandable chips or left filter pane and optional detail drawer. On narrow widths collapse sidebar and filters into accessible panels; results remain list/table with readable wrapping. No mandatory PWA.

### Filter contract
| Group | Options |
|---|---|
| Career | Four official careers; curated and independent from community evidence |
| Hierarchy | SDE-backed Ship Tree class, inventory group, faction, tech I/II/III, edition/meta group where present |
| Characteristics | Exact positive SDE attributes and explicit base fitting projection; multiple selections support AND / OR; labels are display names, not inferred role taxonomy |
| Bonuses | Browse exact normalized SDE `typeBonus` records in the encyclopedia; no taxonomy labels drive Ship Browser filtering |
| Community role evidence | Wiki-sourced role cues with source link and caveat; discovery only, not official career/activity data |
| Capabilities | covert cloak, jump drive, nullification, bubbles, mining holds, remote rep, command burst |
| Weapon/tank | energy/hybrid/projectile/missile/drone; shield/armor/hull; tank style when evidence exists |
| Combat/fleet role | brawl, kite, snipe, tackle, DPS, EWAR, logistics, command, scouting |
| Character | can fly, missing skills, unknown, min supported trait value, recommended fit skills, clone restriction, estimated unlock time |
| Cost | deferred until market extension |

Across filter groups AND. Career remains independent from the separately labelled community role evidence filter; all other Ship Browser filters use SDE fields, with character eligibility combining SDE prerequisites and the private snapshot. Reset clears filters, not character/work. URL query stores non-private choices only; active character stays private. Debounce input; combine search with filter predicates. Hide irrelevant options or report zero; when parent changes clear incompatible child selection and explain. Eligibility switches disabled with explanation until snapshot available. Unknown cannot satisfy "can fly". Sort by name, class, relevance, training time (unknown last); no opaque best-in-EVE ranking. Virtualize or paginate only when measured needed. Allow compare selection persistence across filters.

## Ship Tree
Use a faction rail, searchable class lanes and selectable hull nodes inside an original EVE-inspired map surface. Preserve sourced hierarchy and distinguish conceptual progression. Show counts, tech text, skill eligibility, selected state and the ordered SDE faction characteristics. Clicking a hull keeps the user in the tree and opens a persistent inspector with SDE identity, class/faction context, characteristics, role bonuses and a link to the full ship detail. The current lanes are a data-accurate SDE grouping view, not a claim to reproduce the proprietary in-game branch/order graph; that evidence remains open. Ship Browser activity and career labels resolve reviewed records from the canonical activity catalog; unmapped hulls remain explicitly unknown.

## Ship detail
Header: name, faction, group, size, tech/edition, source/build, current character status. Sections:
1. Intended activities, official/community/inferred/personal badges and why; strengths, limitations and recommended progression. Activity links open filtered browser.
2. Exact ship traits as sourced; each row links encyclopedia. Skill-dependent: skill name, per-level magnitude/unit, active/trained level, current, next, max V, difference; fixed role traits separate.
3. What-if control: skill slider 0–V with 0 only where appropriate; independent scenario, reset to character, invalid clone scenarios clearly labeled as hypothetical. Never confuse with active level.
4. Base attributes: high/mid/low, hardpoints, fitting resources, drones, and the currently imported defense, targeting and mobility attributes. Units, source, base vs skilled explicitly labeled; fitted Dogma simulation remains separate.
5. Ship prerequisites, missing skills, active/trained levels, queue-linked finish estimates and explicit no-ETA state.
6. Fits grouped by activity and provenance, copy EFT, missing skills, validation notes. Compare and favorite actions.

## Encyclopedia screen
Search normalized SDE `typeBonus` text, filter by SDE bonus kind, and show the associated skill context and hulls. Functional categories, aliases, explanations and activity suitability are deferred until each mapping has separate evidence; no hardcoded taxonomy examples are claimed current.

## Skills workspace
The Skill Planner route will become an EVE-inspired skills workspace rather than a simple list. It keeps three related views visible or quickly switchable:

- **Skill Catalogue:** searchable SDE skill groups and skills, with trained level, active level, ESI `skillPoints`, level-V target, and explicit unknown state when the character snapshot is missing or partial.
- **Skill Plans:** verified AIR/faction plans only when a source inventory and redistribution decision support them; owner-created personal plans are separate and owner-only. A plan shows target skills, prerequisites, completion state, queued versus unqueued work, and ETA assumptions.
- **Training Queue:** read-only ESI queue entries with position, target level, start/finish timestamps, SP progress, and queue total. Queue-unavailable, stale, denied-scope, and empty-queue states must remain distinct; the app never writes to the EVE queue.

The visual direction may borrow the information architecture of the supplied EVE screenshots—catalogue/plans tabs, skill-group navigation, faction or career plan selectors, and a persistent queue rail—but the implementation remains an original UI. Faction or career association is metadata for sourced plans, not an inference about the character's current faction or membership. Corporate plans and complete official-plan coverage remain unresolved until source and rights research is complete.

## Career and character views
Career cards display official top-level and actual validated activity headings; distinguish AIR from Academy, PvE/PvP orientation not restriction. The Careers & Activities page now has a static `/activities` library/detail experience backed by one canonical JSON record containing eight source-linked solo activity guides and all 430 SDE ships, career filtering, solo/group context, exposure and gate labels, SDE hull links, Tier I/II/III progression bands with three candidates per tier, exact SDE role-bonus text, curated candidate pros/cons, expanded session/value/decision notes, source-labelled wormhole/mining income evidence with caveats, fit direction, progression links and an official activity index. Ships without reviewed mappings remain explicitly unknown. The detail page covers how-it-works, session loop, requirements, value model, decision factors, watch-outs, pros/cons and source evidence. Standing-gated activities must show the selected entity, threshold, current source value and last checked time; activities with no standing gate identified in reviewed sources must say so. Missing standings or other optional evidence stay unknown. The current Characters panel lists active character, SP, snapshot freshness, a read-only SDE-named skill inventory with active/trained levels and per-skill SP, ESI attributes, and a queue with ESI SP progress, finish timestamps and derived countdowns. Unknown/unavailable/error states stay explicit; queue time is not treated as proof of skill completion. Skill planning, training-time formula recalculation, and clone policy remain separate work.

### Solo activity detail wireframe

```text
┌ Activity: Level 4 Security Missions ─────────────── Character ▼ ┐
│ Enforcer · Solo-capable · Highsec / agent access                 │
│ What it is                                                     │
│ How a session works                                             │
│ Requirements             │ Watch out for                        │
│ Standing: 5.0  [unknown]│ Declines / standings loss             │
│ Clone: Omega    [ready]│ Travel, ship loss, NPC damage          │
│ Ship + fit       [missing skills]                               │
│ Pros / cons             │ Progression                          │
│ Related ships · bonuses · fits · skill plan                    │
│ Sources: official support · Academy · reviewed date             │
└─────────────────────────────────────────────────────────────────┘
```

This is an original information layout, not a copy of the EVE client. Profitability is shown as payout inputs and owner-labelled assumptions until a separate market model is approved.

## Fitting / plans / comparisons
Fit filter by activity/hull/source/eligibility; structured high/mid/low/rig/subsystem/charges/drones/cargo, raw EFT copy, errors and patch. Plans show dependency order, target level, required SP, ETA assumptions, queued vs unqueued training and marginal benefits. Compare 2–4 ships side-by-side aligned on same units and context, not color alone. Unknown and unsupported displayed explicitly.

## States and accessibility
Loading skeleton, disconnected and stale snapshots, rate limit next attempt, source unverified, no matches, no ship needed, incomplete fit, revoked consent, partial import/quota exhaustion; never fabricate results. Keyboard focus for sidebar, labels & screen-reader announcements, contrast WCAG AA target, no hover-only action. User acceptance tests T01–T12 in TESTING_STRATEGY.
