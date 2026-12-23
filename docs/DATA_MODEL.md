# Logical data model

All EVE identifiers use source numeric IDs (or canonical decimal strings consistently); app entities use stable slugs/UUIDs. UTC ISO timestamps. Reserve null/unknown distinct from zero, false, missing and unsupported. Version schemas and migrations. Never join on display names where IDs exist.

## Public normalized static JSON (generated, versioned)
| Entity | Key | Important fields |
|---|---|---|
| Manifest | releaseId | sdeBuild, schemaVersion, taxonomyVersion, reviewedAt, hashes, counts, license/source links |
| Category / Group | categoryId / groupId | name, parent, published |
| Ship | typeId | groupId, name, published, flyable status, sizeId, factionId, techLevel, edition, marketGroupId, compact SDE dogma attribute map, fitting projection, effects, slot counts, hardpoints, drone bay/bandwidth, sourceId |
| Ship Tree Faction / Group | factionId / groupId | localized description, icon reference, ordered SDE element IDs, display prerequisites; visual branch/order evidence remains separate from raw grouping |
| TreeNode / TreeEdge | nodeId / edgeId | display label, parent or from/to, edge kind, order, source; progression ≠ skill requirement |
| ShipTrait | traitId | typeId, source skillId nullable, role/skill/conditional kind, exact description, value, unit, direction, effect/attribute references, formula mapping, supported flag |
| Skill | skillId | official SDE name and groupId; the generated registry is the public name lookup for private ESI skill IDs |
| Requirement | ownerTypeId + skillId | level, source, kind (hull/module/skill) |
| Module | typeId | category/group, slot, charges, fitting attrs, restrictions, requirements, effects |
| Source | sourceId | URL, publisher, retrievedAt, build/revision, classification, evidence locator, rights, completeness |
| Career / Activity | careerId / activityId | name, official label, source, parent, description summary, requiresShip, solo profile, exposure, payout type, evidence |
| Activity Gate | activityId + gateId | kind (standing/clone/subscription/skill/ship/fit/site/risk), target ID, comparison, threshold, source, status and explanation |
| Activity Guide Section | activityId + sectionId | section kind (how-it-works/requirements/watch-outs/pros-cons/progression), source-labelled content, links, review status |
| BonusCategory / BonusDefinition | bonusId | family, label, aliases, mechanics, units/direction, uses, caveats, links |
| TraitBonusMap | traitId + bonusId | mapping method, confidence, review status, source |
| ActivityCapability | activityId + bonusId/capabilityId | required/preferred/optional, explanation, site constraints |
| ShipActivity | shipId + activityId + evidenceId | primary/secondary, official/community/inferred/personal, rationale, source, supported caveats |
| CommunityShipRoleEvidence | shipId + role + sourceId | normalized community role cue, source wording, retrieval date, license and completeness caveat; never an official career or eligibility fact |
| PublicFit | fitId | hullId, activity IDs, title, source, revision, EFT where permitted, slots/charges/drones, validation status |

Store compact SDE attribute values by numeric attribute ID and keep matching attribute/unit definitions in the generated catalog registry. Preserve all normalized `typeBonus` branches, including miscellaneous conditional/mode text, rather than treating it as a role-only field. Use group and faction mapping tables rather than infer faction from name. Ship eligibility includes clone rules beyond the SDE skill list.

## Private Firestore (proposed paths)
- `owners/{ownerUid}`: preferences, activeCharacterId, schema version; fixed allowlisted owner.
- `owners/{uid}/characters/{characterId}`: name, corp/alliance IDs if fetched, connection status, lastSuccessfulSync, latestSnapshotId, clone status (unknown/manual/verified source), source metadata.
- `.../characters/{id}/snapshots/{revision}`: total SP, unallocated SP (nullable), snapshot times, explicit skills/queue/attributes status, attributes, queue, skill counts; store skills/queue as subdocuments or bounded shards if necessary. Each skill record: skillId, trainedLevel, activeLevel, `skillPoints` (the ESI `skillpoints_in_skill` field). Queue entries: position, skillId, target level, optional start/finish time, SP fields. Missing or unavailable values remain unknown/null.
- `owners/{uid}/fits/{fitId}`: personal fit, revision, modules, notes and provenance.
- `owners/{uid}/plans/{planId}`: target, desired skills, assumptions, ordering, timestamps.
- `owners/{uid}/syncRuns/{runId}`: redacted status, timings, count, endpoint class, error code, next retry; no raw credentials.
- `owners/{uid}/characters/{id}/activityEvidence/{revision}`: optional standings, loyalty balances and PI colony summaries; route/scope status, retrievedAt, source compatibility date and nullable values. This is read-only evidence, not a payout ledger or a claim of activity success.
- `owners/{uid}/favorites/{key}`: hull/activity/fit identifiers.
Client can read own snapshots only, not edit ESI data; allowed personal writes validated by rules. Script privileged writer restricted by IAM and application allowlist. Avoid one-document-per-calculated-bonus; compute lazily. Choose shard bounds with Firestore 1 MiB document limit in mind; avoid indexed large arrays/notes as appropriate. Query by selected character; no global scans.

## Private Apps Script properties
EVE client config, per-character refresh token/current token only if needed, ephemeral OAuth state and verifier, owner/project identifiers, trigger config, sync checkpoint; no secrets in Firestore, Docs or Sheets. Check property sizes; use owner-private store with no editor sharing. Rotate tokens atomically and delete on disconnect. No plaintext secrets in source exports.

## Sheets and Docs
Sheets: Careers, Activities, ShipGroups, Ships (read-only generated subset), ShipBonuses, ShipRequirements, ShipActivities, BonusTaxonomy, Modules (subset), Fittings, FittingModules, Skills, SkillPrerequisites, Sources, SyncHistory, Configuration (non-secret). Optional character summary tabs only explicit owner export, not authoritative. Columns include stable IDs, provenance, reviewedAt, revision; reject duplicates/orphans. Define editable sheets vs generated sheets; manual notes kept separately. Docs use generated sections keyed by persistent tab IDs; user notes not overwritten.
