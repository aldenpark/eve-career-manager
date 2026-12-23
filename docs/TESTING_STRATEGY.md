# Testing and acceptance

Use Vitest or equivalent for pure TS, React Testing Library, Firebase Local Emulator Suite for Rules and integration tests, Playwright for browser flows; actual choices pinned in Phase 1 after compatibility research. Local servers only temporary development. CI optional free runner subject to approval. Never use real private data in fixtures.

| Test ID | Scenario / expected outcome | Requirement |
|---|---|---|
| T01 | Four careers, source tags; missing Academy fit content explicit; no invented official headings | R01,R12 |
| T02 | Published pilotable hull coverage compared to manifest, hierarchy paths unique as intended, invalid parent/edge detected | R02 |
| T03 | Career exception + SDE class/group/tech/faction + text + eligible; reset clears, empty state; URLs restore filters | R03,R17 |
| T04 | Encyclopedia entry opens correct filtered results, synonyms resolve, unsupported traits remain unmapped | R04 |
| T05 | Ship details distinguish base/role/skill/current/max, show limitations and progression; compare values share units/context | R05,R07,R11 |
| T06 | Select character A then B, no leakage/cached wrong result; stale and disconnected states, read-only scope | R06,R15 |
| T07 | Active III trained V uses III; 7.5×4=30; fixed +5 stays fixed; level V next capped; hypothetical resets; unknown snapshot not zero | R07 |
| T08 | Positive/negative/absolute percentages, reduction throughput, resist operation, unsupported T3/conditional effects not fabricated | R07,R08 |
| T09 | DAG dedup/shared prerequisite target max, cycle/missing ID fail, clone unknown, invalid fit slots/hardpoints/rig; skill status distinct | R08,R10 |
| T10 | Parse EFT slot/charge/drone quantities, malformed/oversized/unknown module; copy/download round trip; source and validity visible | R09 |
| T11 | Skill plan respects prerequisites and queue, ETA unknown if attributes missing, excludes already trained levels; no ESI POST | R10 |
| T12 | Keyboard filters/menus, mobile responsive, labels/contrast/empty/error/loading states; screenshot review of main screens | R16 |
| T13 | SDE schema drift, duplicate IDs, missing joins, archive traversal/oversize, manifest mismatch; atomic release/rollback | R14 |
| T14 | OAuth invalid/missing state, replay, wrong issuer/audience/signature/subject, revoked consent, rotation lock, token redaction | R06,R15 |
| T15 | ESI 304/401/403/420/429/5xx, retry-after/cache windows, pagination/schema errors, pointer unchanged on incomplete snapshot | R06,R18 |
| T16 | Firebase unauth/wrong UID reads/writes denied; own snapshots read-only; own validated plans/fits writable; default denied | R15 |
| T17 | Script synthetic REST IAM write and owner SPA read; unauthorized script route blocked; no CORS/paid workaround | R15 |
| T18 | Docs private tab tree export, repeated export no duplicate, manual notes safe, source/build visible; Sheets invalid edit rejected | R13 |
| T19 | Inspect build for secrets/private fixtures, dependency audit, quotas + no billing, saved static bundle size, no local runtime | R15,R18 |
| T20 | Disconnect removes/revokes credentials and stops sync; explicit delete/export private content; old state never presented as current | R18 |
| T21 | Ship catalog unit tests derive 430 ships, 17 Ship Tree faction layouts, 52 Ship Tree classes, and 1,025 distinct SDE bonus records from the pinned generated catalogue; Hecate dogma/fitting fixtures cover attributes and miscellaneous mode bonuses; curated activity fields cannot affect SDE search | R03,R04,R14 |
| T22 | Community role parser preserves source metadata, resolves evidence to SDE type IDs, exposes explicit role cues as a separate filter/search layer, and never mutates official career arrays | R03,R14,R15 |
| T23 | Ship characteristic predicates match only exact positive SDE attributes or base fitting projection; AND/OR combinations are deterministic; the built UI contains the selectable Ship Tree map, hull inspector, characteristic controls, base-characteristic detail and ship-detail navigation markers | R03,R04,R05,R16 |
| T24 | Characters panel renders owner snapshot summary, explicit skills/queue/attribute statuses, ESI attributes when available, empty/unavailable queue states, and queue finish ETA without treating missing time as zero | R06,R07,R16 |
| T25 | Generated SDE skill registry has unique IDs/names; ship prerequisite and bonus joins resolve to it; Characters panel renders SDE skill names plus separate active/trained levels and keeps unknown states explicit | R03,R06,R14,R16 |
| T26 | Skills serializer preserves valid `skillpoints_in_skill`, encodes missing values as null, rejects malformed skill levels/SP, and the UI renders per-skill SP without calculating it | R06,R07,R16 |
| T27 | Queue SP progress uses only ESI current/start/end SP, clamps display percentage, and remains unknown when any input is missing or invalid | R06,R07,R16 |
| T28 | Ship detail joins missing SDE prerequisites to private active/trained levels and matching ESI queue finish times; unqueued or missing finish times remain `No ETA` | R06,R07,R16 |
| T29 | Reference-sheet imports reject unknown tabs, missing/duplicate stable keys, unsafe URLs and private-looking fields; canonical revision is unchanged by row/property reordering | R13,R15 |
| T30 | SDE manifest comparison reports release/table drift without mutating the pinned manifest; release checklist covers rollback, Spark/quota, security and source-license evidence | R14,R15,R18 |
| T31 | Readiness keeps missing skills/invalid fit/clone restriction as blockers, missing evidence as unknown, and only estimates training time from an explicitly validated rate | R08,R10,R12 |
| T32 | Pinned SDE `skillPlans` and `cloneGrades` retain source IDs, named skill requirements, generic type milestones, valid levels and explicit unknown account-policy boundaries; the Skills workspace renders official plans read-only and never treats missing ESI levels as zero | R03,R06,R14,R16 |

## Implemented local checks

- `npm run test:unit` runs the pure-domain, Apps Script serialization, and SDE normalization tests, including the shared Ship Browser catalog predicate.
- `npm run test:smoke` builds the static site and checks the emitted bundle for full SDE coverage, Ship Tree and characteristic controls, base-characteristic detail, direct `typeBonus` presentation, and removal of the obsolete seven-ship/taxonomy UI markers.
- `npm run test:coverage` runs the unit suite through `c8` with minimum 95% statement/line/function and 80% branch coverage for the exercised domain/SDE modules, then runs the smoke contract through the same thresholds. Smoke coverage measures execution of the contract test, not browser-rendered React code.
- `npm run test:community` checks the pinned wiki-role parser with a synthetic wikitext fixture; it never uses private character data or performs a live write.
- These checks do not deploy, authenticate a character, or use private fixtures. Browser E2E and Firebase Rules Emulator coverage remain separate checks.

## Real data checks following approval
Use verified static sample hulls spanning scan/mining/combat/command/T3, match in-game trait display to SDE and supported formula output; compare sample fits with Pyfa/current game under controlled skill/implant/fleet conditions. Record version and tolerances; unknown differences become tracked defects, not hidden approximations. Connect one test character with minimal scopes, compare active/trained levels to game, sync manual/trigger with PC off, test revoked consent and second character. No gameplay-changing API. Verify Docs/Sheets private permissions visually. Browser E2E on Firefox/Chrome desktop and narrow screen. Test release rollback from known-good manifest.

Definition of done: requested requirement ID test evidence, source versions, code review, no secret/cost issues, useful UI error handling, docs updated. No claiming suite passed unless actually run. Planning ZIP includes specifications only; tests not yet implemented or run.
