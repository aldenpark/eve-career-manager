# Classification: ship hierarchy × career × activity

Keep three axes independent: (1) EVE ship family/size and official inventory group, (2) tech level/faction/edition, (3) functional capabilities and career activities. The generated catalogue now preserves both SDE `groupID` and `shipTreeGroupID`; the latter is the official SDE Ship Tree grouping signal, not a claim that the SDE alone reproduces the complete in-game presentation graph. The following remains a planning taxonomy for functional labels, not a claimed exhaustive activity classification.

| Family | Groups / functional branches to validate | Illustrative role |
|---|---|---|
| Corvettes / shuttles | Starter ships, shuttles | Starter activities, transport |
| Frigates | T1 combat/attack/exploration/EWAR/logistics, mining frigate; Assault Frigate, Interceptor, Covert Ops, Stealth Bomber, Electronic Attack Ship, Logistics Frigate, Expedition Frigate | exploration, PvP, resource gathering |
| Destroyers | T1 turret/missile/drone; Interdictor, Command Destroyer, Tactical Destroyer | small target combat, bubbles, boosts |
| Cruisers | T1 combat/attack/drone/EWAR/logistics; Heavy Assault, Heavy Interdiction, Combat Recon, Force Recon, Logistics, Strategic Cruiser | diverse PvE/PvP and fleet support |
| Battlecruisers | Combat, Attack, Command Ship | larger firepower, fleet boosts |
| Battleships | T1 turret/missile/drone, Marauder, Black Ops | heavy PvE, fleet, covert operations |
| Industrial/resource | Hauler, specialized holds, Blockade Runner, Deep Space Transport, Mining Barge, Exhumer, Industrial Command, Freighter, Jump Freighter, salvage and specialized hulls | resource acquisition & logistics |
| Capitals | Dreadnought, Carrier, Force Auxiliary, Supercarrier, Titan, Capital Industrial | capital combat and support |
| Special editions | Unique/special/event hulls where published and flyable | explicit exceptional traits |

Do not label all functional branches official groups; e.g. attack vs combat or drone cruiser may be useful subtypes within a single group. Include faction branches and T3 modes/subsystems. Navy/pirate are editions/factions, not tech levels. Document exclusions (NPC, nonflyable, obsolete, unavailable). Audit actual tree edges; no implied exact skill prerequisite from visual progression.

## Career activity catalogue
Official AIR support categories verified (see DATA_SOURCES E6). Academy website headings are separate and require full browser inventory. The mappings below are supplemental application tags unless individually sourced, not asserted official headings.

| Career | Supplemental practical activities | Primary matching signals |
|---|---|---|
| Explorer | relic, data, cosmic signatures, wormhole navigation, combat probing, ghost sites, combat exploration, scouting, Project Discovery | scan strength/deviation/time, virus, cloak, mobility; combat tank as appropriate; no ship needed for Project Discovery |
| Industrialist | ore/ice/gas/moon mining, salvaging, hauling, hazardous travel, compression, boosting, refining, trade, blueprint research, manufacturing, reactions, T3/capital/booster/structure production | yield/duration/residue, mining holds, tractor/salvage, cargo, cloak, tank, bursts; many station activities no hull needed |
| Enforcer | missions L1–L4+, belt ratting, anomalies, DED, escalations, abyssal, incursions, wormhole PvE, epic arcs, burner missions | sustained DPS, application, resistance, local/fleet repair, capacitor, site eligibility |
| Soldier of Fortune | solo/small gang/fleet, FW, ganking, brawl/kite/snipe, gate camp, covert hunting, EWAR, tackle, logistics, command, interdiction, ESS, capital/structure warfare | damage, mobility, tackle, disruption, remote repair, buffer/resistance, fleet abilities |

### Current community evidence layer

The app now exposes a separate `Community role (wiki evidence)` filter from the pinned [EVE University Ship type quick reference](https://wiki.eveuniversity.org/Ship_type_quick_reference). It currently preserves explicit class/notes cues for exploration, mining, salvaging, hauling, logistics, industrial command, fleet command, covert operations, interdiction and electronic warfare across 125 hulls. These labels are discovery evidence only: they do not assign a Career, prove an official activity, calculate a bonus, or establish eligibility. The source page warns that its list is incomplete and may contain outdated notes/errors, so unknown remains unknown and the snapshot must be reviewed on refresh.

Academy indexed examples E3–E5: industrial hauler/manufacturer/salvager/miner and specialist production; Enforcer missions/bounties/incursions/abyssal; Soldier militia/pirate, fleet support, nanogangs, black ops/covert and capital. Record whether these are activity headings or certified skill plans after live inspection; do not promote index summaries to complete official taxonomy.

## Match and evidence model
An activity definition includes skill target, required capabilities (only genuine restrictions), desirable attributes and environmental constraints (e.g. acceleration gates hull restrictions, abyss size/tier, fleet doctrine). Evaluate capabilities, not merely bonuses: Catalyst may salvage due to free highs, not dedicated salvage bonus; ship suitability also depends on cost, fit, target, speed, slots and skills. Gila example is multirole PvE/PvP, not an official universal best. T3 hull capability depends on subsystem or mode; mark conditional.

For each association keep evidence type: official CCP recommendation, community validated recommendation, deterministic inference, personal preference. Multiple coexist. Explain each match, caveats and what does not match; primary/secondary optional curated ranking, not unsupported objective score. Hard restrictions filter only if verified. Use weighted optional matches if wanted, explain and allow sort by objective metrics. Activity without ship still appears. No forced career assignment.

## Initial comparison test cases (illustrative, verify traits from SDE)
Heron/Buzzard/Astero (probe/hack/covert), Venture/Prospect/Endurance (ore vs gas vs ice distinctions), Noctis/Catalyst (bonus vs slot suitability), Vexor/Caracal/Gila (different DPS), Osprey/Guardian/Scimitar (remote repairs), interceptor vs interdictor, Command Destroyer vs Command Ship, Tengu/Loki configurable role, Marauder vs Black Ops. Do not carry forward inaccurate prior demo traits (verify e.g. gas vs ice specialization, stealth bomber cloak limitations).
