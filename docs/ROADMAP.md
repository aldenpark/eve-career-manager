# Implementation roadmap — ordered tasks and gates

Phase 0 research report: `docs/PHASE0_RESEARCH.md` (reviewed 2026-12-20). Phase 0 is complete as documentation research. Subsequent owner-approved work created the Spark project, private Apps Script integration, and classic Hosting release; no billing account is attached.

Work in one small task per Codex prompt. Stop after Phase 0 for review; use existing docs as acceptance baseline. Each phase requires tests, a brief demo or evidence, and updated decisions. Owner approves deployment/resource/account operations separately.

| Phase | Tasks / dependencies | Acceptance / gate |
|---|---|---|
| 0 Research | P0.1 verify official exact ESI OpenAPI and SDE schema/build; P0.2 browser inventory Academy all activities and fits, actual Ship Tree; P0.3 design private Spark/GAS OAuth + Firestore proof; P0.4 licensing/quotas, ADRs and data coverage; P0.5 report options | Documentation research recorded. Academy inventory, exact OpenAPI contract, Apps Script IAM roundtrip, and Ship Tree evidence remain gates for Phase 1/2. Owner approval required before spike/implementation |
| 1 Scaffold & integration spike | P1.1 private Git, TS workspace and Vite starter; P1.2 local emulators and deny-default Rules; P1.3 owner-approved Spark test project, Google sign-in; P1.4 private GAS via clasp + synthetic Firebase REST write; P1.5 fixed callback routing and EVE SSO proof | T14/T16/T17/T19; local and Apps Script EVE authorization-code exchange, read-only ESI call, token refresh, and snapshot sync passed for one approved character |
| 2 SDE & tree | P2.1 importer/download manifest; P2.2 normalize published ships, groups, skills and traits; P2.3 preserve official SDE Ship Tree groups/factions and coverage; P2.4 normalize all `typeBonus` branches plus compact dogma attributes/effects and base fitting projection; P2.5 deterministic validation | Full 430-record pinned SDE catalogue is generated and validated with 513 published Skill-category records, 17 Ship Tree faction layouts, 52 groups, 1,025 distinct bonus records, Hecate attribute/fitting fixtures, and explicit unknown preservation. Exact in-game visual branch/order reconstruction, module normalization and fitting eligibility remain open |
| 3 Careers & encyclopedia | P3.1 curated activity & fit evidence; P3.2 direct SDE `typeBonus` presentation; P3.3 source-boundary explanations; P3.4 verified examples, coverage | T01/T04; list incompleteness and official vs inferred; supplemental taxonomy deferred |
| 4 Web vertical slice | P4.1 shell/route/nav and original dark UI; P4.2 tree/browser filters and deep links; P4.3 bonus encyclopedia/detail; P4.4 comparisons and empty states | Current slice includes an interactive SDE faction/class Ship Tree, exact SDE characteristic filters with AND/OR selection, base attribute/fitting presentation, and the full generated SDE catalogue. Career remains the sole curated Ship Browser exception. The encyclopedia renders direct SDE `typeBonus` records, including miscellaneous/mode records, and can filter by the same ship characteristics. URL filter restoration, fitting/module eligibility, clone policies, and comparison remain open. |
| 5 Character integration | P5.1 secure EVE consent per char; P5.2 token store/refresh/revoke; P5.3 ESI adapter caching, validation; P5.4 scheduled/manual sync and snapshot store; P5.5 dashboard character switch and freshness; P5.6 skills workspace | Local and Apps Script OAuth passed; skills fetch, refresh rotation, snapshot write, browser readback, character index/selector, freshness display, and read-only Characters panel for SDE-named active/trained skills, per-skill ESI SP, attributes and queue are implemented. Apps Script version 16 is deployed to the existing owner-only deployment. An owner sync refreshed skills and attributes on 2026-12-21; the optional queue call remains unavailable and must be diagnosed through granted scopes before queue payload acceptance. P5.6 initial UI is implemented with an SDE-backed catalogue, source-labelled plan tabs, and a read-only queue rail with unavailable/unknown/empty states. Official plan inventory, queue payload verification, scheduling, multi-character consent, and disconnect/revoke remain |
| 6 Personalized calculations | P6.1 explicit traits and skill/role values; P6.2 what-if; P6.3 prerequisite graph and clone policies; P6.4 integrate browser eligibility and comparisons | Ship detail now joins missing prerequisites to active/trained levels and matching queue ETAs without inferring unqueued training time. Full prerequisite graph, clone policies and comparisons remain open |
| 7 Fittings and plans | P7.1 parse/source official permitted EFT; P7.2 library and personal import; P7.3 skill eligibility/structural validity; P7.4 ordered plan and ETA, activity readiness | T09–T11; full Dogma not implied |
| 8 Docs & Sheets | P8.1 Drive folder/curated sheet schema; P8.2 validated import; P8.3 tabbed reference export idempotent; P8.4 settings links/update status | T18, owner verifies private folder and notes |
| 9 Updates/release | P9.1 update detection, cached manifests/diff; P9.2 release manual/approved free CI; P9.3 cost/reliability/security audit; P9.4 backup/export and restore checklist; P9.5 deployment approval | All R/T criteria, documented limitations, costs verified, PWA excluded |

## First implementation-ready tickets (after Phase 0)
- P1.1 inputs: approved ADR, local Node tooling; create workspace and strict TS, lint/test/build scripts; no cloud CLI mutations; acceptance offline build/test.
- P1.2 write rules model and fixtures; emulator proof owner-only access; acceptance denial tests.
- P1.4 produce small independent GAS synthetic writer and SPA reader; manual owner approval and console verification. Record API scopes and permissions, no client secrets.
- P2.1 create versioned SDE importer with sample small fixture, manifest/checksum, no full raw archive commits; acceptance rerun identical output and reject drift.
- P3.2 map explicit trait IDs to bonus definitions with review status; acceptance report unmapped count.
- P4.2 build accepted wireframe with synthetic fixtures, demonstrate SDE-backed ship class/group/tech/faction + Career exception + eligibility; acceptance T03/T12.
- P4.2 current slice: interactive faction/class lanes use the imported SDE Ship Tree records; characteristic filters use exact positive SDE attributes or the explicit base fitting projection and support AND/OR. Exact in-game branch/order remains an evidence gap under O05.
- P5.6 skills workspace: catalogue groups use the pinned SDE Skill-category registry; trained/active levels and per-skill SP use the private ESI snapshot; the Training Queue is read-only and uses ESI start/finish/SP fields when the queue scope is granted; Skill Plans distinguish verified AIR/faction plans from owner-created personal plans. Acceptance requires explicit unavailable/unknown states, no queue writes, and no invented official plan content.

## Handoff queue

Cross-cutting quality gate: `.github/workflows/quality-security.yml` now runs typechecking, unit and smoke coverage checks, Firestore Rules tests, the production smoke test, npm audit, CodeQL when the repository supports code-scanning storage, and pull-request dependency review. `.github/dependabot.yml` keeps npm and workflow actions current. The audit is intentionally blocking at high severity; the current dependency findings are documented in `docs/CI_SECURITY.md` and require a separate remediation decision. Browser-rendered coverage remains deferred until Playwright browser tests are approved and added.

Current stopping point: local implementation and tests are green, the private Apps Script deployment is version 16, and the current static bundle was released to Firebase Hosting on 2026-12-21 as Hosting version `1401d7e22cf380e5`. The Characters panel now launches the existing owner-only Apps Script `?action=sync` route after Firebase owner sign-in; no EVE token or secret crosses the browser boundary. Browser and direct asset verification confirmed the live bundle contains the auth prompt, sync action, `skillPoints`, `SP progress`, and queue-status UI strings. An owner-authenticated sync refreshed skills and attributes; the queue status was `unavailable`, so no queue payload is claimed. The local queue-diagnostics patch now reads the official JWT `scp` claim, preserves a read-only boundary, and classifies 403 scope denial separately, but it is not deployed yet. Hosting now disables caching for root HTML so releases do not require a manual cache purge. Firestore Timestamp values are normalized before snapshot and queue dates are rendered, preventing a valid synced character from being labeled `Sync unknown`.

Resume in this order:

1. Run the updated owner-only diagnostics: `getEveGrantedScopes()` reports safe scope booleans from the EVE SSO JWT `scp` claim, and `?action=sync` labels an ESI 403 as `denied-scope` or a post-refresh 401 as `unavailable`. If `hasQueue` is false, reauthorize EVE and sync again; if it is true but the queue is still denied, inspect the registered client/consent without weakening optional-data handling.
2. Finish the remaining P5 work: scheduled/manual refresh policy, multiple-character consent and switching, disconnect/revoke, and stale/failure UI.
3. Finish P5.6: verify the queue payload after scope diagnosis, inventory official AIR/faction plan content and rights, and replace only the current plan empty states with source-verified records. Keep official SDE, ESI, verified AIR/faction-plan, community, and personal evidence visibly separate.
4. Continue P6–P9 in order: full prerequisite graph and clone policy; fitting/module eligibility and plan ETAs; Docs/Sheets export; update/release and backup checklist.

The queue-diagnostics patch is complete locally; after its owner-approved Apps Script deployment and one owner sync, finish only the first remaining P5 item that the owner approves. Do not add another data source or weaken the read-only boundary.

## Codex task template
```text
Read AGENTS.md and relevant docs. Implement only task Pn.n after approved prerequisites.
Explain requirements/acceptance, files planned, security and cost impacts.
Use official sources and source/version evidence, synthetic data unless explicitly approved.
Run focused tests and relevant build; report commands/results and any gaps.
Update docs/decisions. Do not deploy, enable billing, connect accounts or expand scope.
Stop when this task is complete or a decision is needed.
```
