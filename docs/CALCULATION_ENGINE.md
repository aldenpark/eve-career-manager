# Calculation engine specification

Pure TypeScript functions shared by UI and export worker where runtime compatible. Inputs: versioned SDE, verified normalized trait/formula map, character snapshot, selected hull and hypothetical plan. Outputs include value, unit, formula ID, evidence, status (supported/conditional/unknown), reason and revision. No network fetch or mutable global state in calculations.

## Bonus semantics
For a supported linear per-level trait with coefficient p, active skill L in [0,5]: nominal bonus p × L. Example with hypothetical 7.5% per level at IV = 30%; V = 37.5%; step = 7.5 percentage points. Fixed role bonus constant independent of skills. Use explicit unit (absolute points, percent, multiplier, duration). Do not add independent percentage effects blindly. A 5% per-level cycle reduction at IV means 0.8× base cycle, hence 1/0.8 = 1.25× throughput if all else equal. Resistances generally modify remaining damage: illustrative 50% base with supported 20% reduction of remaining damage -> 60%; validate effect operation before applying. Never claim examples correspond to actual hulls without source.

Supported MVP: explicit verified trait magnitude, fixed and simple linear/scalar operations; display raw exact trait for unresolved formulas. Conditional modes, subsystem bonuses, skill interactions, stacking penalties, heat, implants, fleet buffs, CPU/powergrid effects and conditional states require documented Dogma semantics. Do not sum trait percentages across different attributes or present complete fitted stats from nominal traits. Show source operation and no calculation for unsupported effect. Compare per-trait current/next/max; next level capped at V, actual clone limit may prevent it. Current reflects active not trained skill (trained V, active III -> III). Missing skill in confirmed complete snapshot = untrained level 0; missing snapshot/partial data = unknown. Fixed bonuses displayed even when unable to board with note.

## Eligibility

The current ship browser implements the first bounded case across the generated 430-record SDE catalogue: direct hull skill prerequisites from pinned SDE `typeDogma` records, checked with active skill levels from the latest complete character snapshot. A separate pure fit validator compares selected module CPU, powergrid and calibration requirements plus published slot/hardpoint requirements with the ship's base SDE capacities. The generated catalogue also preserves CCP's four Alpha `cloneGrades` skill-ceiling records, and a pure helper can check an explicitly selected Alpha what-if against item prerequisites. Skill records preserve SDE rank and primary/secondary attribute references; the Skill Catalogue uses CCP's documented SP curve and SP-per-minute formula for a baseline next-level estimate when current ESI SP and attributes are available. Missing attributes/effects remain `unknown`; the validator does not claim module-to-ship restriction validity, character account state, clone non-skill restrictions, charge compatibility or full Dogma validity.

Build DAG from explicit requiredSkill/level relationships verified against SDE. Recursively compute transitive closure, maximum target per skill, detect cycles/missing IDs, memoize. Evaluate active levels and verified account/hull restrictions for current use; use trained/SP for progress and projected level. Distinguish:
- can fly / missing active skills / clone restricted / unknown;
- can train (prerequisites/clone allowance) vs can board;
- modules skills met / missing / unknown;
- fitting feasibility separate: parsed, skill-eligible, structurally validated (slot counts, hardpoints, rigs size/calibration, module/ship restriction, drone capacity/bandwidth, subsystem/mode, charges); CPU/PG only if known and supported. Do not mark fully fit-valid without verified fitting calculations.
Site entry/encounter readiness separate from boarding. CCP's Static Data guide identifies `cloneGrades` as the exact Alpha skill-level source, but Alpha/Omega account state cannot be inferred from the character skills payload alone. Use an explicitly selected Alpha grade only as a skill-ceiling what-if, mark the character's account state unknown unless separately verified, and avoid unsupported full clone inference.

The official [Useful Formulae](https://developers.eveonline.com/docs/guides/useful-formulae/) guide defines skill points needed by rank and level and skill points per minute as primary attribute plus half the secondary attribute. The app applies that formula only to a baseline estimate from current ESI values; an ESI queue finish time, when present, remains the authoritative active-training estimate.

## Skill planning
For target ship/fit/activity preset, gather all required target levels, dedupe shared prerequisites at maximum required level, topological order with stable deterministic tie-break, compare existing skill queue. Use current SP and documented rank thresholds, attributes, implants/remap assumptions; if attributes unavailable show unknown ETA or explicit user-provided assumptions. Confirm official SP thresholds and training rate (commonly primary + secondary/2 for Omega) and clone modifiers before coding. Queue timestamps authoritative for currently queued estimate, but may be paused/missing; do not double-count queue progress. Display separate unlock estimate vs proficiency improvement and maximum V scenario. No automatic writes to EVE skill queue.

Optional readiness: transparent ratio of explicitly named goal skills/module eligibility, no official career level. Prefer checklist and "X of Y targets" over arbitrary score. Explain marginal benefit per skill rank and assumptions; user chooses tradeoffs rather than black-box optimizer.

## Contracts / validation
Suggested functions: normalizeTrait, evaluateTrait, evaluateShipEligibility, evaluateFitSkills, validateFitStructure, expandPrerequisites, estimateTrainingPlan, matchActivities, compareShips. Use discriminated result types. Fixtures cover positive/negative signs, absolute points, role fixed, zero and V, active vs trained, unknown, cycle reduction, resistance, duplicate DAG, cycles, invalid IDs, invalid slot and fit, stale snapshot and character switching. Cross-check actual sample values with in-game or Pyfa under same skill/loadout/effect conditions; don't use Pyfa code without license review. Full Dogma simulation deferred.
# Activity matching boundary

The pure matching helper supports empty selection, `ANY`, and `ALL`. It does not infer eligibility: missing character or fitting evidence is labeled `unknown`, never converted to eligible or ineligible.

Bonus encyclopedia records preserve the ship type ID, bonus type ID, numeric value, unit ID, importance, and plain-text official description. This is display data only; it is not a fitted-stat or character-bonus calculation.

Synthetic character snapshots preserve trained and active skill levels separately. Missing levels remain `null`; the validator does not turn absent data into zero.
