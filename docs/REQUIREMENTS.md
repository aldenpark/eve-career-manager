# Product requirements

## Personas and journeys
Alden is an experienced developer and EVE player. He wants to understand unfamiliar ships without memorizing them, browse by EVE's ship sizes/classes, find vessels for a specific career activity or capability, compare alternatives, and determine what his character can actually fly and gain from training. One Google account owns the app; multiple EVE characters may be connected individually.

## MVP requirements and acceptance criteria

| ID | Requirement | Acceptance criterion |
|---|---|---|
| R01 | Four official Academy careers | Explorer, Industrialist, Enforcer, Soldier of Fortune displayed with official activity labels, source links and verified fit associations; missing content explicitly flagged. |
| R02 | Ship Tree | All verified published flyable hulls indexed by stable type ID; navigate faction, size, group, tech/faction edition; no forced single career per hull. Coverage/exclusions reported. |
| R03 | Ship Browser | Search SDE ship names/trait text; combine the curated Career exception with SDE-backed Ship Tree class, inventory group, tech, faction and character eligibility filters. Reset, results count, empty state; URL stores public filter state. |
| R04 | Bonus Encyclopedia | Every normalized SDE `typeBonus` record shows exact trait text, value/unit, fixed versus skill-dependent/capability kind, skill context and associated hulls. Supplemental explanations and taxonomy mappings remain deferred until separately evidenced. |
| R05 | Ship details | Show class, faction, tech, slots, hardpoints, drones, mobility, tank, exact skill and role traits; intended/secondary activities, rationale, limitations and progression paths. |
| R06 | Character connection | Owner-only Google sign-in, separate EVE consent per character; manual sync and scheduled sync; show timestamps, stale/revoked status, skills, queue, SP and attributes where supported. |
| R07 | Personalized bonuses | For each supported trait show skill and per-level value, active/trained level, current, next active level, max V and fixed role bonus; hypothetical slider never changes character state. Unsupported mechanics marked unknown. |
| R08 | Ship and fitting eligibility | Recursive prerequisites, active levels, account restrictions; list missing skills and differentiate skills from slot/CPU/PG/rig/legal fit validity. Unknown clone status not guessed. |
| R09 | Fitting library | Source-labeled official/community/personal fits tied to hull and activity; preserve EFT payload where permitted, modules by slot, quantities, drones/cargo; copy/import/export, parse errors and validation status. |
| R10 | Skill planner | Choose hull, fitting or activity target, resolve/dedupe prerequisites, queue order, estimate time with assumptions, show benefit per level; no ESI writes or automatic queue edits. |
| R11 | Compare ships | Compare two to four hulls within or across classes; show base vs character-specific vs projected values, missing/unsupported data and activity rationale. |
| R12 | Career/activity views | Official structure with practical supplemental tags, suitable ships/fits, prerequisites, recommended progression and optional readiness based on explicit targets. No claim of official career level. |
| R13 | Google reference | Generate/update Docs in selected private Drive folder, tabs for overview, careers, characters, ship/bonus reference, fittings, planner, sources; link from app. Sheets editable curated data with validation and explicit import. |
| R14 | Data updates | SDE manifest/build ID, schema validation, diff preview, rollback; no partial release; source last verified and import status available. |
| R15 | Zero cost and security | Spark/classic Hosting, free database, private script, no paid services or computer runtime. Tests deny unauthorized access; secrets never reach frontend. Quota exhaustion degrades safely. |
| R16 | UI/accessibility | Original dark utility-oriented desktop design, responsive, keyboard navigation, readable contrast, accessible controls and tables; no generic dashboard substitution. |
| R17 | Discovery explanations | Every match can show which traits/capabilities make it useful, missing desirable capabilities, eligibility and source; matching is deterministic, not an opaque ranking. |
| R18 | Reliability and portability | Cache public immutable data; last known-good character snapshot on ESI outage; export personal non-secret preferences and fits; opt-in deletion/disconnection. |
| R19 | Skills workspace | Provide an original EVE-inspired Skill Catalogue, Skill Plans and read-only Training Queue. Use pinned SDE skill groups, private ESI skill/queue data, and source-labelled AIR/faction or personal plans; preserve unavailable/unknown states and never mutate the EVE queue. |
| R20 | Solo activity advisor | Provide a dedicated activity library and detail pages. Each activity must explain how it works, entry and character requirements, standing/subscription/ship/fit gates, risks, pros/cons, progression links, and source evidence. Character readiness must use explicit `ready`, `blocked`, `unknown`, and `not applicable` states; unverified profitability must not become a ranking. |

## Priority
R01–R05, R17 are the initial vertical slice, followed by R06–R10, R11–R14, R20 and release hardening R15–R19. Security/cost requirements apply from first task. No PWA, market feeds, paid backend, full fitting simulator, public multi-user service or direct game actions in MVP. A fully functioning release must satisfy all requirements above, even if phases deliver smaller increments.

## Activity matching
Career is the top-level official navigation; activity has many-to-many relations to ships and bonus categories. Some activities (trade, manufacturing, Project Discovery) need no ship; say so. Official recommendation and inferred suitability are separate labels. Explorer/Industrialist/Enforcer are PvE-oriented, Soldier is PvP-oriented, not exclusive boundaries or safety guarantees. The initial solo activity slice is documented in [`SOLO_ACTIVITY_ADVISOR.md`](SOLO_ACTIVITY_ADVISOR.md); standing-gated activities and activities with no standing gate identified in reviewed sources must remain distinct, and missing standings are unknown rather than zero.
