# Solo activity advisor

Status: static guide data and Careers & Activities UI implemented locally 2026-12-23, including eight solo/group Tier I/II/III ship-comparison bands, three hull candidates per tier, 20 source-backed fitting patterns, SDE role-bonus display, curated hull trade-offs, expanded activity decision notes, and source-labelled income evidence for wormhole hacking and mining. Optional character evidence and profitability modeling remain deferred. This is not a profitability ranking or a claim that every activity is fully modeled.

## Goal

Give a solo player a dedicated place to answer:

1. What does this activity involve?
2. Can this character start it now?
3. What is missing: skills, ship, fit, clone state, subscription state, standing, or site knowledge?
4. What can go wrong, and what trade-offs am I accepting?
5. Where did each fact come from?

The activity page must link to the relevant ships, exact SDE bonuses, fittings, skills, character snapshot, standings evidence, and source records. It must use a checklist and explicit evidence states, not an opaque "best ISK" score.

## Proposed navigation

- `/activities` — the activity library and solo comparison entry point.
- `/activities/{activityId}` — the detailed activity guide.
- Existing career pages link into the same activity records; they do not duplicate activity facts.
- Activity details link out to `/ships`, `/ships/{typeId}`, `/bonuses`, `/fits`, `/plans`, and `/characters` with public IDs only in URLs.

### Activity library filters

- Official career: Explorer, Industrialist, Enforcer, Soldier of Fortune.
- Activity type: Abyssal, missions, faction warfare, exploration, combat sites, wormholes, planetary industry.
- Solo profile: solo-only, solo-capable, or group-oriented.
- Exposure: highsec, lowsec, nullsec, wormhole, or instanced/trace risk.
- Entry state: available, blocked, unknown, or no ship required.
- Character-specific gates: standing, clone/subscription, skills, ship, fit, or missing ESI evidence.

### Activity detail sections

1. **What it is** — concise explanation using official terminology.
2. **How a session works** — entry, objective, completion, payout type, exit, and failure conditions where sourced.
3. **Requirements** — subscription/clone, standings, skills, ship class, fit/module constraints, location/site access, and optional data.
4. **Character readiness** — each gate shows `ready`, `blocked`, `unknown`, or `not applicable`, with the evidence and last-checked time.
5. **Watch out for** — ship loss, PvP exposure, timers, standings loss, taxes, travel, scanning, or stale data.
6. **Pros and cons** — solo suitability, activity intensity, setup cost, exposure, repeatability, and operational burden. These are decision aids, not official rankings.
7. **Progression** — sourced starter path, next ship/fit/skill targets, and links to the read-only planner.
8. **Sources and evidence** — source kind, URL, retrieval date, version/build, exact locator, rights/caveat, and confidence. Official, community, inferred, and owner-entered evidence stay visibly separate.

### Ship comparison tiers

Each operating context exposes curated `Tier I`, `Tier II`, and `Tier III` progression bands. These are planning labels for increasing investment or specialization, not official EVE requirements, Tech I/II/III classifications, or universal rankings. Every hull still displays its actual generated SDE faction, group, and tech level, and the character-specific eligibility decision remains separate. A future revision may leave a tier unknown rather than inventing a recommendation when the evidence is insufficient.

Each tier contains multiple candidate hulls. Candidate cards show exact normalized SDE fixed role bonuses, capabilities and skill-dependent bonus text, followed by separate curated pros/cons. The SDE traits are official static-data records; the pros/cons and activity role labels are planning guidance and must not be presented as CCP requirements.

Activity details also include a session loop, value model and decision factors. Wormhole hacking and mining additionally show source-labelled community estimates, site/resource breakdowns and caveats. These explain how the activity works and what should drive a solo/group choice without asserting a fixed income rate.

## Fitting evidence

The catalog now includes 20 fitting patterns across exploration, combat sites, wormhole scouting/gas/salvage, mining, Planetary Industry hauling, Factional Warfare, Abyssal Deadspace and security missions. A pattern is a source-backed role recipe, not a copied EFT fit: it names applicable hulls or classes, slot roles, example modules where the source supports them, trade-offs, evidence kind and source URLs. Official Academy/support material supplies activity constraints and starter patterns; EVE University supplies practical progression and safety guidance. The newer Pioneer, Outrider and Odysseus hulls are explicitly sourced from CCP's Catalyst material. The UI must keep these separate from SDE bonuses and character readiness.

No pattern proves current fit legality, CPU/powergrid, module prerequisites, Alpha/Omega access, market price, weather/site suitability or full Dogma output. Those checks belong to the fitting and calculation workspaces. Unknown ships and unsupported activity combinations remain unknown rather than receiving a generated fit.

The canonical public record is [`data/curated/ship-activity-guidance.json`](../data/curated/ship-activity-guidance.json). It contains all eight activity definitions and one record for every published SDE ship. A ship with no reviewed mapping is retained with `activityStatus: unknown`; it must not receive invented activities, roles, pros or cons. The React UI resolves the selected ship and activity by SDE type ID, so adding or revising guidance updates one data source rather than creating separate ship pages.

## Initial solo activity set

| Activity | Official evidence and relationship | Entry gates to model | Standing result from current research | First product treatment |
|---|---|---|---|---|
| Abyssal Deadspace | Enforcer/Abyssal Academy content; official support describes filament entry, tier/weather, solo cruiser entry, cooperative frigate/destroyer variants, traces, and ship/capsule loss | Filament, tier, allowed hull class, fit/skill readiness, timer and loss risk | No standing gate identified in the reviewed official sources; keep as `not documented`, not a claim of absolute absence | Explain a bounded solo PvE session and lethal failure modes; do not publish pasted ISK/hour estimates as facts |
| Factional Warfare | Soldier of Fortune/AIR activity; four empire militias, low-security warzones, LP rewards and warzone state | Selected militia, faction standing, lowsec/PvP exposure, ship/fit, LP conversion | Individual enlistment requires standing with the chosen faction to be non-negative | Show faction choice, standing check, warzone risk, LP source, and the fact that solo sites receive less LP than a fleet according to the support article |
| Planetary Industry | Industrialist/AIR activity; official Academy says PI requires Omega; support describes colonies, extraction, processing, customs-office export and taxes | Omega state, PI skills, colony/planet setup, customs office/export path, hauling | No faction-standing gate identified in the reviewed official sources; customs-office ownership/taxes are separate | Treat as semi-passive production/hauling, show export limitations and taxes, and avoid promising monthly ISK without market and planet inputs |
| Exploration | Explorer Academy activity: probe scanning, relic/data hacking, Sleeper caches, wormhole routes and escalations | Probe/hacking fit, skills, route/site environment, PvP awareness | No standing gate identified in the reviewed official sources | Link scanning, hacking, ship bonuses and progression; label nullsec/wormhole reward claims as risk-dependent |
| Combat sites and escalations | Explorer/Enforcer Academy content: combat anomalies, escalation chains and DED-style sites | Combat ship/fit, site difficulty, damage/tank readiness, location and escalation evidence | No standing gate identified in the reviewed official sources | Separate direct site access from escalation chance; do not turn site difficulty into an ISK guarantee |
| Level 4 security missions | Enforcer Academy mission path; official standings support defines agent-level requirements | Chosen agent/corporation/faction, combat fit, skills, clone state and agent access | Level 4 agents require minimum standing 5; the support rule also requires no relevant “Standings With You” relationship at -2 or lower | Show the exact selected agent and the standing calculation inputs instead of a generic faction badge |
| Solo wormhole operations | Explorer Academy describes C1–C6 wormholes, Sleeper sites and higher rewards with higher danger; industrialist material also covers gas | Scan/safe-travel fit, site class, combat or gas fit, exit plan, PvP risk | No standing gate identified in the reviewed official sources | Show relic/data site ranges only as community estimates with scan-time, loot and loss caveats; split scanning, combat, gas and PI/industry into linked sub-activities |
| Mining and resource gathering | Industrialist Academy and official mining support describe Venture entry, barges, Exhumers, expedition frigates, and industrial command ships with fleet/compression roles | Resource type, space, harvesting fit, skills, hauling/compression plan, account state and loss boundary | No standing gate identified in the reviewed official sources | Show low active-income trade-offs, highsec/ice/ore/gas comparison ranges as user-provided community estimates, and preserve low-attention and industry value |

The user-provided "top money makers" list is retained as discovery input. Its ISK/hour ranges, community ship rankings, and claims such as a specific hull being the best are not official evidence and remain explicitly labelled community/personal estimates until a separate market-and-fit methodology exists.

## Standing model

Standing is a first-class gate, not a generic activity label:

- A standing requirement names the target entity type (`agent`, `corporation`, or `faction`), stable numeric ID, comparison, threshold, modified/unmodified context, source, and last checked time.
- Level 2–5 agent access follows the official agent-standing rule; level 4 uses the documented minimum of 5.0, subject to the additional -2 cutoff described by the support article.
- Faction Warfare enlistment records the selected faction and tests the official individual-enlistment rule: standing must not be negative.
- Activities without a documented standing gate show `No standing gate identified in reviewed sources`, not `standing not required`.
- A missing or stale standings snapshot produces `unknown`; it never becomes `blocked` or `ready` by default.
- Standing skills and derived standings can affect the displayed value. The app should show the source value and avoid silently recalculating it until the relevant formula and current skill semantics are validated.

## Character data needed later

The current skills/queue sync is not enough for this page. The future optional read-only activity sync may request:

| Data | ESI route | Scope | Use | State |
|---|---|---|---|---|
| NPC standings | `GET /characters/{character_id}/standings/` | `esi-characters.read_standings.v1` | Agent, corporation and faction gate checks | Proposed; requires consent UX and live schema verification |
| Loyalty points | `GET /characters/{character_id}/loyalty/points/` | `esi-characters.read_loyalty.v1` | FW and mission LP context | Proposed; never a payout guarantee |
| PI colonies/layouts | `GET /characters/{character_id}/planets/` and `GET /characters/{character_id}/planets/{planet_id}/` | `esi-planets.manage_planets.v1` | Existing colony and extractor context | Proposed; optional and read-only |

These scopes must remain optional. A character can use the activity library without granting them. ESI responses stay in the private Apps Script/Firestore path; the public build receives only the allowlisted, status-labelled snapshot fields.

## Profitability boundary

The first activity page should not rank activities by a universal ISK/hour number. Profit depends on ship loss, fit cost, market prices, LP conversion, location, risk tolerance, time-on-task, success rate, and player skill. The initial UI should instead show:

- payout type and where it comes from;
- setup and recurring costs when sourced;
- active versus semi-passive workload;
- exposure and loss conditions;
- owner-entered assumptions, clearly labelled;
- a later, separately sourced market model if profitability is approved.

## Implementation sequence

1. Maintain the eight activity records and all 430 ship records in the canonical JSON source with source metadata, career links, requirements, risk flags, and explicit standing state.
2. Build the `/activities` library and `/activities/{activityId}` detail page using synthetic character/standing fixtures.
3. Link activity requirements to existing SDE ship, trait, module, skill, fitting, and planner records.
4. Add an optional standings sync and render agent/FW readiness only after the route, scope, cache headers, and payload schema are verified.
5. Add LP and PI data only as separate optional capabilities; do not broaden the first consent request unnecessarily.
6. Evaluate a market/profitability extension separately, with live-price freshness, loss-cost assumptions, and source/licensing review.

## Official sources reviewed

- [AIR Career Program](https://support.eveonline.com/hc/en-us/articles/5194673685148-AIR-Career-Program) — career/activity labels.
- [Explorer Academy](https://www.eveonline.com/eve-academy/careers/explorer) — scanning, hacking, combat sites, wormholes and starter exploration ships.
- [Enforcer Academy](https://www.eveonline.com/eve-academy/careers/enforcer) — missions, combat sites, escalations and Abyssal activity.
- [Industrialist Academy](https://www.eveonline.com/eve-academy/careers/industrialist) — mining, production, trade and Planetary Industry.
- [Soldier of Fortune Academy](https://www.eveonline.com/eve-academy/careers/soldier-of-fortune) — faction warfare and solo/fleet combat context.
- [Abyssal Deadspace support](https://support.eveonline.com/hc/en-us/articles/360000852629-Abyssal-Deadspace) — filament, tier, trace, timer and loss mechanics.
- [Factional Warfare support](https://support.eveonline.com/hc/en-us/articles/203209072-Factional-Warfare) — militia standing gate, warzone states and LP rewards.
- [Standings support](https://support.eveonline.com/hc/en-us/articles/203217152-Standings) — agent thresholds and standing effects.
- [Planetary Interaction support](https://support.eveonline.com/hc/en-us/articles/203269871-Planetary-Interaction) and [Alpha/Omega support](https://support.eveonline.com/hc/en-us/articles/213020969-Alpha-and-Omega-Clone) — PI subscription/export constraints.
- [ESI overview](https://developers.eveonline.com/docs/services/esi/overview/) and [API Explorer](https://developers.eveonline.com/api-explorer) — authenticated route/scope contract and compatibility-date policy.
