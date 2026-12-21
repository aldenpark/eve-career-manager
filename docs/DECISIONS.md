# Decision register

Status: Phase 0 research complete on 2026-12-20. Owner-approved Spark, Apps Script, EVE SSO, Firestore, and classic Hosting vertical-slice validations are recorded below. No billing account is attached. Remaining proposals still require their own evidence and approval.

| ID | Decision | Status |
|---|---|---|
| D01 | React/TypeScript/Vite desktop-first responsive on classic Firebase Hosting Spark | agreed |
| D02 | Firestore + Firebase Google Auth, single owner multiple EVE characters | agreed direction |
| D03 | Apps Script for secure ESI sync + Docs/Sheets; no dedicated backend | agreed direction; EVE skills sync and snapshot persistence proven; queue/attributes adapter, explicit snapshot-status/null schema, and read-only Characters panel implemented; owner sync refreshed attributes on 2026-12-21, while queue remains unavailable; the normal sync now persists safe queue/attribute scope-status enums alongside ESI request status, without exposing private data; Apps Script version 19 is deployed; Docs/Sheets remain |
| D04 | Versioned static JSON, curated Sheets, Docs generated reference | agreed direction |
| D05 | Official careers and ship hierarchy, direct SDE bonus encyclopedia as MVP; supplemental activity/taxonomy cross-filters remain deferred, with a separate source-linked community role evidence layer allowed | agreed |
| D06 | $0 hosting/no billing/no self-hosting, PWA later | agreed |
| D07 | Prefer private GAS top-level callback, scheduled server-side sync and Firestore REST IAM | callback, owner-only sync, synthetic write/delete, and browser readback passed; attributes refreshed in the owner sync, but the optional queue remains unavailable and scheduling remains; bounded conditional ESI cache and failure handling are deployed, with no trigger yet |
| D08 | Compute explicit supported traits and skill eligibility; not full Dogma in MVP | proposed, intentional limitation |
| D09 | Use daily sync and manual refresh respecting cache; optional hourly queue | conditional ETag/Cache-Control adapter is implemented and deployed; cadence/trigger still requires separate approval and testing |
| D10 | Owner-only hard allowlist and no secrets in client/Firestore | mandatory security |
| D11 | Ship Browser filters are SDE-backed except for the curated Career dropdown and separately labelled community-role evidence; Ship Bonus Encyclopedia renders normalized SDE `typeBonus` records only | accepted 2026-12-20; all `typeBonus` branches, including miscellaneous/mode records, are now preserved |
| D12 | Community role evidence may use a pinned EVE University Wiki snapshot, with source wording, retrieval date, license and caveat preserved; it must not be presented as official career/activity data | accepted 2026-12-20 |
| D13 | Public ship records preserve compact SDE dogma attribute values, registry definitions, effects, base fitting projection and Ship Tree faction layouts; fitted-stat simulation is not implied | accepted 2026-12-20; formulas and module validation remain separate |
| D14 | Ship characteristics are filterable only through exact positive pinned-SDE attributes or the importer’s explicit base fitting projection; multiple selections support AND/OR, while UI group names are not official EVE taxonomy | accepted 2026-12-20 |
| D15 | Resolve private ESI skill IDs to display names from the pinned public SDE Skill-category registry; never copy names or invent missing skills in private snapshots | accepted 2026-12-20; 513 published skills generated and ship prerequisite/bonus joins validated |
| D16 | Preserve ESI `skillpoints_in_skill` as nullable private `skillPoints`; display it beside active/trained levels, but never derive it from level or use it as an ETA without a separately validated formula | accepted 2026-12-20; deployed in Apps Script version 19, while live payload proof remains open |
| D17 | Use GitHub-native Actions quality/security gates: repository tests, CodeQL, Dependency Review, npm audit, and Dependabot; no paid third-party scanner or runtime credential in CI | accepted 2026-12-21; workflow uses least-privilege permissions and SHA-pinned actions; current npm audit findings remain a separate remediation task |
| D18 | Enforce automated coverage in CI with c8 for unit-tested domain/SDE code and the existing built-bundle smoke contract; do not claim browser coverage until Playwright browser tests exist | accepted 2026-12-21; unit thresholds are 95% statements/lines/functions and 80% branches; smoke contract uses the same thresholds |
| D19 | Add an EVE-inspired Skills workspace with Skill Catalogue, Skill Plans, and a read-only Training Queue | proposed 2026-12-21; catalogue uses pinned SDE skill groups and private ESI levels/SP, queue uses the optional read-only ESI payload, personal plans remain owner-only, and AIR/faction plan coverage requires source verification |
| D24 | Keep personal skill plans browser-local until a private persistence contract is approved | implemented 2026-12-21; plans contain only user-entered names plus pinned SDE skill IDs/target levels in localStorage, never character snapshots or credentials; official AIR/faction and corporation plans remain separate and source-gated |
| D20 | Preserve the last known-good character snapshot when sync fails; persist only allowlisted attempt timestamp/status metadata on the private character index | proposed 2026-12-21; implemented locally with `success`/`failed` status and Firestore update-mask protection; deployment and live failure simulation remain open |
| D21 | Store EVE refresh tokens per character in private Apps Script properties; select by numeric character ID and verify token subject before sync | proposed 2026-12-21; implemented locally with legacy-token migration and 401 refresh isolation; no token reaches the browser, but deployment and second-character consent/switching proof remain open |
| D22 | Resolve the three open moderate Dependabot alerts with npm overrides for the transitive `glob`/`minimatch` graph; keep the change dev-only and validate the resolved tree before CI | implemented locally 2026-12-21; `npm ls` is clean and the lockfile resolves `glob` to 14.0.9 and vulnerable `minimatch` ranges to 11.0.21; PR checks remain the release gate |
| D23 | Treat SDE Dogma `requiredSkill1..3` pairs as the source of the skill prerequisite graph | implemented 2026-12-21; the importer now preserves direct skill prerequisites for all published SDE skills, the UI expands direct and transitive edges with explicit unknown/cycle states, and character readiness compares only active ESI levels |

## Open research decisions (record ADRs and exact evidence)
| Question | Options / test | Impact |
|---|---|---|
| O01 How does private OAuth callback work? | exact EVE redirect registration + supported Apps Script callback; validate JWT crypto/runtime and deployment separation | callback proof passed; hardening and multi-character consent remain |
| O02 Can GAS write Firestore on Spark securely? | Google OAuth datastore scope + IAM REST synthetic roundtrip; verify API/project linkage and permissions; manual import fallback, no billing | skills snapshot write passed; broader sync policy remains |
| O03 How does owner activate Firebase access? | Google sign-in with verified UID allowlist bootstrap; no anonymous, no open rules; test other Google account | owner-only browser access passed; other-account regression remains |
| O04 Exact career activities and fit payload? | interactive inventory, approved extraction/manual curation, source/licensing; community role evidence is separate and non-authoritative | blocks official completeness |
| O05 Actual Ship Tree hierarchy? | official/in-game evidence vs SDE grouping; separate display hierarchy, document exclusions | SDE Ship Tree groups are imported and exposed as a separate field; exact visual branch/order and exclusions remain open |
| O06 SDE trait/skill and Dogma semantics? | inspect typeBonus/attributes/effects, verified mapping registry; sample Pyfa/in-game check, unsupported report | all typeBonus branches, requiredSkill1..3/level1..3, compact typeDogma values, effect IDs and base fitting fields are imported; personalized/fitted formula validation remains open |
| O07 Alpha/Omega and training formulas? | verify source data and API fields; explicit clone assumption when unknown, calculate only supported ETA | blocks eligibility/ETA accuracy |
| O08 Docs tab creation and update? | Docs API advanced service/test with nested tabs and scopes; manual pre-created tabs fallback | blocks automated nested tab generation |
| O09 Static update workflow? | Node local build (no runtime dependency), optional free CI/manual publish; measure sizes and quota | release process |
| O10 Data retention & export scope? | owner chooses history (proposed 30 days/latest), Drive folder, whether include private char/fit info; no public export | privacy and cost |
| O11 Apps Script property quotas/token storage & secure library? | check key/value limits, rotation concurrency and vetted JWT lib; no third-party secrets | auth release gate |
| O12 Source and image/data terms? | CCP developer terms, Academy fit reuse, EVE U/Pyfa licenses, lawful imagery or omit | distribution |
| O13 What official skill-plan content can be reproduced? | inventory the in-client/AIR plan labels and skill lists, verify CCP source and redistribution terms, separate faction/career metadata from personal plans | blocks certified-plan completeness; no invented plans |

## Phase 0 recommendations

- Keep D01–D06 and D08 as the accepted planning baseline.
- Treat D03 and D07 as accepted for the verified skills-sync vertical slice. Keep the no-dedicated-backend and no-billing constraints unchanged; queue payload proof (currently unavailable), scheduled sync, multi-character consent, and Docs/Sheets work still need separate proof. Per-character token storage and selected-character switching are implemented locally but not deployed. Attributes refreshed in the owner sync on 2026-12-21.
- The synthetic Apps Script Firestore write, restricted cleanup, browser readback through deployed Rules, EVE authorization-code callback, owner-only sync route, and online skills snapshot write/readback succeeded on 2026-12-20. The verification returned only aggregate metadata; no token or private character payload was returned to the browser.
- Keep O04 open. Update O05: the importer now preserves 17 SDE Ship Tree faction layouts, 52 `shipTreeGroups`, 366 published Ship-category records with a Ship Tree group and 64 without one. It does not claim exact in-game branch/order completeness.
- Keep O06 open for formula validation. The importer now preserves all official `typeBonus` branches, compact `typeDogma` values, dogma/effect definitions and base fitting fields; no fitted-stat or personalized trait formula is validated by documentation alone.
- Accept D12 for discovery only: the current snapshot maps 125 hulls from explicit EVE University Wiki class/notes cues, keeps 23 unresolved source names visible in the snapshot, and leaves official careers/activities unchanged. The source page itself warns that its list is incomplete and may contain outdated/errors; refresh and review it separately from SDE imports.
- Add `docs/PHASE0_RESEARCH.md` as the research evidence record. Future resource, account, permission, or deployment changes still require owner approval.

ADR template: ID/title/status/date; context; official evidence and version; options; proposed decision and rationale; zero-cost/security implications; tests/observed results; owner approval; rollback; superseded decisions. Preserve the verified private Apps Script path; do not silently change to a paid backend or public privileged endpoint.
