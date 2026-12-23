# Source verification and ingestion ledger

Reviewed 2026-12-20 and extended 2026-12-23 using official web documentation; the pinned SDE skill-plan, clone-grade and solo-activity evidence were revalidated 2026-12-23. This is documentation research, not a live authenticated integration test. Recheck at implementation. Source links are authoritative starting points; EVE developer docs are collaborative third-party developer documentation on CCP's developer site. Do not copy lengthy descriptions or distribute assets without confirming rights.

| ID | Official source | Verified finding |
|---|---|---|
| E1 | [Academy careers](https://www.eveonline.com/eve-academy/careers) and [Academy support](https://support.eveonline.com/hc/en-us/articles/360021678720-EVE-Academy) | Four careers; Academy recommends training and fits. |
| E2 | [Explorer](https://www.eveonline.com/eve-academy/careers/explorer) | Page and career verified; direct text extraction returned JS shell. |
| E3 | [Industrialist](https://www.eveonline.com/eve-academy/careers/industrialist) | Search index exposes activity headings and Venture/barge progression; complete dynamic fit payloads not verified. |
| E4 | [Enforcer](https://www.eveonline.com/eve-academy/careers/enforcer) | Index describes NPC missions, bounties, incursions, abyssal content; recommends Merlin then Corax as starter progression. |
| E5 | [Soldier of Fortune](https://www.eveonline.com/eve-academy/careers/soldier-of-fortune) | Index includes militia/pirate, fleet support, nanogangs, covert/Black Ops and capitals; starter Rifter, Punisher, Incursus, Merlin. |
| E6 | [AIR Career Program](https://support.eveonline.com/hc/en-us/articles/5194673685148-AIR-Career-Program) | Separate AIR career activity examples: navigation/scanning/hacking/Project Discovery; mining/manufacturing/salvaging/trading; NPC combat/missions/abyssals; PvP/support/faction warfare. Do not conflate AIR goals with Academy website headings. |
| E7 | [Static data](https://developers.eveonline.com/static-data) | Current at review: December 17 2026 build 3857798, JSON Lines and YAML downloadable; typeBonus and types appear in changelog. Pin actual schema after download. |
| E11 | [Static data guide](https://developers.eveonline.com/docs/guides/staticdata/) and pinned SDE `skillPlans`/`cloneGrades` tables | The pinned December 17 2026 release exposes 40 public skill plans and 4 clone-grade skill-ceiling records. `skillRequirements` are named SDE skills; plan milestones remain generic SDE types and may omit a level. Account subscription state is not inferred from clone-grade data. |
| E8 | [ESI overview](https://developers.eveonline.com/docs/services/esi/overview/) | API Explorer defines exact route/scopes; compatibility date mechanism documented. |
| E9 | [EVE SSO](https://developers.eveonline.com/docs/services/sso/) | Registered redirect, authorization-code and PKCE flows, JWT JWKS validation, refresh tokens. |
| E10 | [ESI rate limits](https://developers.eveonline.com/docs/services/esi/rate-limiting/) | Rolling limits, response headers, 429 Retry-After, legacy 420 error limits. |
| E12 | [Standings support](https://support.eveonline.com/hc/en-us/articles/203217152-Standings) | Level 2–5 agents require minimum standings; level 4 is 5.0, and the support article documents the -2 access cutoff and standing skill effects. |
| E13 | [Abyssal Deadspace support](https://support.eveonline.com/hc/en-us/articles/360000852629-Abyssal-Deadspace) | Filament/tier/weather entry, solo cruiser and cooperative frigate/destroyer variants, trace exposure, timer/loss conditions; no standing gate was identified in the reviewed source. |
| E14 | [Factional Warfare support](https://support.eveonline.com/hc/en-us/articles/203209072-Factional-Warfare) | Individual militia enlistment requires chosen-faction standing not to be negative; warzone state controls LP reward context and opposing-faction PvP exposure. |
| E15 | [Planetary Interaction support](https://support.eveonline.com/hc/en-us/articles/203269871-Planetary-Interaction) and [Alpha/Omega support](https://support.eveonline.com/hc/en-us/articles/213020969-Alpha-and-Omega-Clone) | PI uses colonies, extraction/processing and customs-office export; Omega is required for usable PI export, while Alpha cannot export from colonies. |
| E16 | [Explorer Academy](https://www.eveonline.com/eve-academy/careers/explorer) and [Enforcer Academy](https://www.eveonline.com/eve-academy/careers/enforcer) | Official activity evidence for scanning, hacking, relic/data sites, wormholes, combat sites, escalations and missions; no standing gate was identified in the reviewed exploration/combat-site pages. |
| E17 | [Industrialist Academy](https://www.eveonline.com/eve-academy/careers/industrialist) and [Soldier of Fortune Academy](https://www.eveonline.com/eve-academy/careers/soldier-of-fortune) | Official activity evidence for Planetary Industry, trade, production, mining, gas, Factional Warfare and solo/fleet combat; recommendations remain source-labelled and are not profitability rankings. |
| G1 | [Firebase plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) | Spark without billing for eligible products; attaching billing upgrades project. |
| G2 | [Hosting limits](https://firebase.google.com/docs/hosting/usage-quotas-pricing) | Storage/transfer limits; existing releases count. |
| G3 | [Firestore limits](https://firebase.google.com/docs/firestore/quotas) | One free database/project; daily reads/writes/deletes and monthly egress; managed backup/TTL not free. |
| G4 | [Firestore REST](https://firebase.google.com/docs/firestore/use-rest-api) | Firebase ID token -> Rules; Google OAuth -> IAM; datastore OAuth scope. |
| G5 | [Security rules](https://firebase.google.com/docs/firestore/security/get-started) | Browser access secured by rules; server access can bypass rules. |
| G6 | [Auth limits](https://firebase.google.com/docs/auth/limits) | Quotas vary by method; avoid phone authentication. |
| G7 | [Apps Script web apps](https://developers.google.com/apps-script/guides/web) / [manifest](https://developers.google.com/apps-script/manifest/web-app-api-executable) | Execution identity/access modes, including MYSELF; do not leak script OAuth token. |
| G8 | [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas) | Consumer quotas differ; stops on limits. |
| G9 | [Properties](https://developers.google.com/apps-script/guides/properties) | Script/user/document key-value storage; private project essential. |
| G10 | [clasp](https://developers.google.com/apps-script/guides/clasp) | Local source management/deployment from VS Code. |
| C1 | [EVE University Ship type quick reference](https://wiki.eveuniversity.org/Ship_type_quick_reference) | Community class/notes role cues only; page warns the list is incomplete/outdated and contains known errors. Snapshot is source-linked and non-authoritative. |
| G11 | [Docs tabs](https://developers.google.com/apps-script/guides/docs/tabs) | Access tab tree; creation/deletion via advanced Docs service/API, not DocumentApp alone. |
| G12 | [Extend Docs](https://developers.google.com/apps-script/guides/docs) | Generate/update documents; custom menu/sidebar needs bound script. |

## P2.1 importer status

The importer is implemented at `tools/sde/fetch-manifest.mjs` and `tools/sde/import-ships.mjs`. The manifest resolves CCP's `latest` endpoint once and pins release `20261217T111834Z`, build `3857798`, table versions, JSONL URLs, and record-schema URLs for categories, groups, types, bonuses, Dogma, factions, meta groups, Ship Tree, `skillPlans` and `cloneGrades` tables. Raw SDE tables are fetched during import but are not committed.

P2.2 now generates `data/generated/ship-catalog.json`. It includes every published type in the published SDE `Ship` category: 430 records in the pinned release. Each record joins the published inventory group, faction, meta group, Ship Tree group where available, exact role bonuses, per-level skill bonuses, and direct hull prerequisites from `typeDogma`. Bonus link markup is removed only for display; `sourceText` retains the original English SDE string. Missing joins fail the import instead of being silently invented. The same public bundle now carries 40 source-labelled SDE skill plans and 4 clone-grade skill-ceiling records; generic plan milestones are preserved as type IDs and are not relabelled as skills.

The same generated catalogue includes 513 published types from the SDE `Skill` category. A skill is included only when its published group belongs to that category; the normalized `skills` registry preserves `skillId`, official inventory `groupId`, official English group name, and English skill name. Ship prerequisite and `typeBonus` skill joins are validated against this registry. Private ESI snapshots retain numeric IDs and levels; the web app resolves display names from this pinned public registry rather than copying names into private snapshots.

P2.3 evidence: the pinned release contains 52 official `shipTreeGroups`; 366 of the 430 published Ship-category records have `shipTreeGroupID`. The remaining 64 published special, limited, or otherwise unassigned records are retained with a null Ship Tree group and their normal SDE inventory group. The generated catalogue preserves both signals separately. This is an official SDE grouping index, not a claim that the SDE alone reproduces every visual branch or ordering of the in-game Ship Tree.

The importer also generates `data/generated/module-catalog.json` from the same pinned release. It includes the 4,043 published types in the SDE `Module` category, direct `requiredSkill1..3` pairs, compact Dogma attributes/effects and the explicit `cpuUsage`, `powergridUsage` and `calibrationCost` fields. `Structure Module` is excluded. This is a fitting-data foundation only; module slot restrictions, fit validity, clone rules and full Dogma simulation remain unimplemented.
The hosted UI loads this public catalogue lazily on the Fittings route and evaluates only those direct skill prerequisites against the private active ESI snapshot. Character credentials and snapshots are never serialized into the public module data or URL.

P2.4 provides `npm run sde:validate` for release metadata and `npm run sde:validate-catalog` for generated referential-integrity, unique-ID, prerequisite-range and bonus-source checks. The importer writes both the browser pointer and a release-addressed copy under `data/generated/releases/<release>/`, so a later import does not remove the prior generated release. Re-running `npm run sde:import` twice against the same manifest produced the same SHA-256 output (`24ee0c11e9d2e3f179e7057c130fb5841e62850ecead1780191ae71a7cb63086`). Updating requires an intentional new manifest run and review; there is no automatic deployment.

## Generated ship catalogue and review fixture

`data/generated/ship-catalog.json` is now the browser's source and contains the full 430-record normalized catalogue for the pinned release. `data/curated/ship-preview.json` remains as a seven-hull review fixture only; its career/activity labels are overlaid onto matching generated records, while generated SDE descriptions, bonuses and prerequisites remain authoritative.

Career and activity arrays are empty for ships without an explicit curated mapping. They are not inferred from group names or bonus text. The UI calls this out rather than presenting missing classifications as official or complete. This is not full fitting/module or clone/account eligibility.

### Community role evidence snapshot

`data/curated/community-ship-roles.json` is a pinned, normalized snapshot of the [EVE University Wiki Ship type quick reference](https://wiki.eveuniversity.org/Ship_type_quick_reference), retrieved on 2026-12-20. The refresh command is `npm run sde:refresh-community-roles`; it records the source URL, license, retrieval date and the source page's incompleteness/outdated-data caveat. The snapshot currently resolves 125 hulls to one or more explicit class/notes role cues.

These are community evidence labels, not official EVE careers, Academy activities or SDE fields. The importer retains the normalized source wording beside each role. A missing row stays unknown; the app does not turn community evidence into a can-fly result, a skill bonus, or a claim that the source is complete. The browser exposes this as a separate `Community role (wiki evidence)` filter and search text, while the curated Career filter remains independent.

### Filter provenance

- **Official SDE-backed:** faction (`types.factionID` -> `factions`), technology (`types.techLevel` and `metaGroupID`), inventory group (`types.groupID` -> `groups`), Ship Tree class (`types.shipTreeGroupID` -> `shipTreeGroups`), exact trait text (`typeBonus`), published skill names (`Skill` category groups/types), and direct hull prerequisites (`typeDogma` plus the published skill registry).
- **Official SDE characteristic filters:** positive values from the compact `dogmaAttributes` registry/ship attribute map, plus the explicit importer projection for CPU, powergrid, calibration, slots, hardpoints and drones. The UI groups these fields for navigation only; it does not claim those group names are official EVE taxonomy.
- **Character-backed:** `Only ships I can fly` combines those SDE prerequisites with active skill levels from the private ESI character snapshot.
- **Curated classification:** Career is the official-career-shaped curated exception retained in the Ship Browser. Intended activities remain separate Academy/reference data and are not Ship Browser filters. The Ship Bonus Encyclopedia does not use the functional taxonomy; it renders normalized `typeBonus` records directly from the SDE. The career overlay covers only the seven review hulls.
- **Community evidence:** `communityRoles` and `communityRoleEvidence` come only from the pinned EVE University Wiki snapshot. They are source-linked discovery aids and do not replace official careers, SDE hierarchy, SDE traits or character eligibility.

The implementation follows CCP's [Static Data documentation](https://developers.eveonline.com/docs/services/static-data/) and the release metadata recorded in the [SDE release page](https://developers.eveonline.com/static-data). No ship image assets are included because image rights have not been verified.

## P3.1 Academy evidence

The official Academy pages expose activity labels and career guidance, but also mix official Academy content with community-created tutorials/resources. The initial curated catalog should therefore store each item with `sourceKind: official-academy | community-link`, the source URL, retrieval date, and an evidence note.

- Enforcer: agent missions, bounties, Sansha incursions, and Abyssal Deadspace; the page also lists certified skill plans and recommends a Merlin-to-Corax starting progression.
- Industrialist: resource processing, planetary management, science, production, and trade; examples include mining, reprocessing, invention, planetary industry, and market trading.
- Soldier of Fortune: faction warfare, ambushes, covert ships, support, and large fleet combat; listed plans include militia, pirate, fleet support, nanogangs, Black Ops/covert ops, and capital ships.
- Explorer: data and relic sites, Sleeper caches, wormhole space, and harder Sleeper/DED combat sites; the page also documents scanning, hacking, wormholes, and combat-site escalations. It recommends Heron, Magnate, Probe, or Imicus as starting exploration frigates.

Official pages: [Enforcer](https://www.eveonline.com/eve-academy/careers/enforcer), [Industrialist](https://www.eveonline.com/eve-academy/careers/industrialist), [Soldier of Fortune](https://www.eveonline.com/eve-academy/careers/soldier-of-fortune). Fit recommendations and community tutorial links are evidence, not automatically redistributable fitting payloads.

Explorer source: [official Explorer page](https://www.eveonline.com/eve-academy/careers/explorer). AIR Career Program labels are tracked separately from Academy page activities; the official support page lists navigation, scanning, hacking, and Project Discovery for AIR, so those labels must not be silently merged with the Academy catalog.

## Solo activity evidence snapshot

The 2026-12-23 review added a source-labelled solo activity guide and local Careers & Activities UI in [`SOLO_ACTIVITY_ADVISOR.md`](SOLO_ACTIVITY_ADVISOR.md). The canonical [`ship-activity-guidance.json`](../data/curated/ship-activity-guidance.json) contains all eight activity definitions plus one record for each of the 430 generated SDE ships; ships without reviewed activity evidence remain explicitly unknown. It covers Abyssal Deadspace, Factional Warfare, Planetary Industry, exploration, combat sites/escalations, Level 4 security missions, solo wormhole operations and mining/resource gathering, with separate solo/group fit direction, three candidates in explicit Tier I/II/III progression bands, SDE hull links and exact normalized SDE bonus display. Wormhole and mining income ranges are source-labelled community/user estimates with caveats, not official benchmarks. The tiers and per-hull pros/cons are curated planning guidance, not official EVE rankings or Tech-level substitutions.

The official evidence supports a standing gate for Level 4 agent missions and individual Factional Warfare enlistment. The reviewed official sources did not identify a faction-standing gate for Abyssal Deadspace, exploration, combat sites/escalations, wormhole operations or Planetary Industry. The app must display those as `no standing gate identified in reviewed sources`, not as proof that no hidden or context-specific requirement can ever exist.

The owner-provided list also contains community profitability ranges and ship recommendations. Those are useful discovery notes but are not official EVE mechanics, do not establish a best ship, and must not be imported as deterministic ranking data. A future profitability feature needs a separate market-price, loss-cost, success-rate, LP-conversion and source-rights methodology.

P3.4 catalog checks now reject duplicate IDs, missing labels, unsupported career values, and non-HTTPS source URLs. Coverage is intentionally a verified seed, not a claim that it contains every Academy activity or fitting.

The owner verified the P4.1/P4.2 seed UI locally on 2026-12-20. The current UI boundary is stricter: Ship Browser filters are SDE-backed except for the curated Career filter and the separately labelled community-role evidence filter. The Ship Bonus Encyclopedia lists only normalized SDE `typeBonus` records. Curated activity and functional-taxonomy data are not used as ship-browser or encyclopedia filter sources.

Schema correction: the current `typeBonus` record for Rifter `typeID 587` contains nested `types[]` entries, each with its own `typeID` and `bonuses[]`; it does not expose a top-level bonus array. The normalizer preserves this nesting and does not flatten or calculate it.

## Research backlog — not yet verified
- Open all four Academy pages in an interactive browser; inventory every activity card, nested link, plan and fit (title, ship, EFT or export payload, locale, source, date). Record whether content hidden, unavailable or lacks a machine export. Preserve exact labels, paraphrase descriptions; do not invent missing payloads. Verify redistribution and site terms before automated scraping. Prefer small manual curated catalog if needed.
- Download current SDE; inspect actual JSONL keys and schema documentation, typeBonus, groups/types/categories, effects/attributes and requirements. Verify pilotable vs NPC, unpublished/special hulls and actual Ship Tree ordering/branches using in-game evidence. SDE inventory groups may not directly reproduce tree.
- Retrieve current API Explorer/OpenAPI from developer portal; pin compatibility date, endpoint and scopes, cache behavior and response schemas for skills/queue/attributes. Validate active vs trained semantics and clone restrictions against live test when approved.
- Check developer license, branding/image permissions, Pyfa/EVEMon reuse/license compatibility. Sources for supplemental context: [EVE University](https://wiki.eveuniversity.org/), [Pyfa](https://github.com/pyfa-org/Pyfa), [EVEMon](https://github.com/evemondevteam/evemon), [ESI issues](https://github.com/esi/esi-issues). Community advice is never official.
- Recheck the [EVE University Ship type quick reference](https://wiki.eveuniversity.org/Ship_type_quick_reference) before refreshing the community snapshot. Preserve its warning about incomplete/outdated data, source wording and CC BY-SA attribution; do not silently promote those labels into official career/activity data.
- Validate Google consumer-account integration, Drive/Sheets APIs, Docs tab batch-update method and scope, Firebase Google auth and private IAM path. Exact APIs/setup version checked during spike.

## Import policy
Use stable IDs, checksums, version manifest, source evidence at row/trait/fit granularity. Parse upstream raw files outside Apps Script via Node/optional approved Colab; retain only necessary normalized fields. Run referential integrity, published/flyable coverage, diff counts, unknown trait report; review changes before release. Keep previous release. Never dump full SDE or character snapshots into public repo/static site. Mark official content incomplete until the inventory is reconciled. Record source retrieval date and license status, including any manual entries.
