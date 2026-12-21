# Phase 0 research report

Reviewed 2026-12-20. This report records the Phase 0 documentation research baseline. Later approved implementation and verification work is recorded in `docs/ROADMAP.md`, `docs/ESI_INTEGRATION.md`, and `apps/script/README.md`.

## Findings

### Cost and hosting

Classic Firebase Hosting and Firestore remain compatible with the $0 requirement, subject to hard quota limits. Firebase documents Spark as a no-payment plan and warns that linking Cloud Billing automatically upgrades the project to Blaze. Firestore's current free allowance is one qualifying database per project, 1 GiB stored data, 50,000 reads/day, 20,000 writes/day, 20,000 deletes/day, and 10 GiB/month outbound transfer. TTL deletes, PITR, backups, restores, and clones require billing. Hosting limits must be checked against the current Hosting quota page before deployment.

Recommendation: retain classic Hosting + one Firestore database, no Functions/App Hosting/Cloud Run/Storage dependency, no billing account, bounded reads/writes, and a visible quota stop state. Treat the numeric quotas as current documentation values, not permanent guarantees.

### Firestore and Apps Script

Firestore REST accepts either a Firebase ID token or a Google OAuth token. ID-token requests are evaluated by Firestore Security Rules; Google OAuth requests use IAM and can bypass Rules. The documented OAuth scope is `https://www.googleapis.com/auth/datastore`.

Apps Script web apps can execute as the deploying user, but Google explicitly warns not to transmit `ScriptApp.getOAuthToken()` to the client. `MYSELF` access means only the deploying user can access the deployment. Apps Script PropertiesService is an access-controlled key/value store, with quotas and a documented 500 KB per property store limit.

Recommendation: keep the private Apps Script as a top-level, owner-authenticated UI and use a fixed server-side Firestore path allowlist. The design is acceptable only after a synthetic proof establishes that the actual Apps Script OAuth token, Cloud project linkage, IAM role, Firestore database path, and Spark project all work together. Until then, D03/D07 stay blocked. Never replace this proof with a public webhook, client-supplied document path, service-account key, or Rules relaxation.

### EVE SSO and read-only ESI

EVE's official developer documentation confirms registered redirect URLs, authorization-code exchange, refresh tokens, state validation, and JWT verification against metadata-discovered JWKS. PKCE is documented for clients that cannot safely store a secret. ESI routes declare their authentication scopes in the API Explorer/OpenAPI. ESI supports a fixed `X-Compatibility-Date` (or query parameter), versioned routes, cache headers/ETags, floating-window rate limits, `Retry-After` on 429, and an older 420 error limit on applicable routes.

Recommendation: use current GET routes after reading the OpenAPI, pin a reviewed compatibility date, request only the skills and queue scopes actually required, keep refresh tokens and client secret in the private script, validate state/issuer/audience/signature/expiry/subject/granted scopes, and never issue ESI writes. The current OpenAPI maps attributes to the skills scope; the versioned `/v5` form remains legacy-compatible, but the adapter now uses `/characters/{character_id}/...` with `X-Compatibility-Date`.

### SDE and ship hierarchy

CCP's current SDE documentation describes a release-oriented API with JSONL, YAML, per-record JSON, JSON Schema, FlatBuffers, ETags, table versions, `_changes`, and `_schemaChangelog`. The static-data download page currently lists build 3857798 dated 2026-12-17 and includes `types` and `typeBonus`; the release documentation warns that build numbers are not unique and that only current/previous releases are retained.

Recommendation: pin the complete release URL and release identifier, not only `latest` or build number. Import only required tables, retain schema/release hashes, validate joins and published/flyable status, and preserve a previous generated release. Treat SDE groups as source inventory, not proof of the in-game Ship Tree. The visual tree and exclusions need separate official/in-game evidence.

### Academy activities and fittings

The reviewed Academy career pages and AIR Career Program support four Academy careers and distinguish AIR activity examples from Academy navigation. Search/index results are not enough to prove a complete dynamic activity or fitting inventory: the Academy pages can render a JavaScript shell, and no machine-readable fit payload was established in this research pass.

Recommendation: do not publish a claim of complete official activity or fit coverage. After approval, perform a bounded browser inventory of each official Academy page, record exact labels and links, and record missing/hidden/export-unavailable fits explicitly. Use manually curated, source-linked records unless redistribution and payload rights are confirmed.

### Community role evidence

The [EVE University Ship type quick reference](https://wiki.eveuniversity.org/Ship_type_quick_reference) provides useful role cues in its class and notes columns, including scanning, mining, salvaging, hauling, logistics, command, covert operations, interdiction and electronic warfare. The page also explicitly warns that the list is partly incomplete, contains outdated notes and known errors. This is community evidence, not an EVE API, SDE or Academy authority.

Recommendation: keep a retrieved, source-linked snapshot separate from official careers and activities. Preserve the source wording, retrieval date, license and caveat; expose it as optional discovery/filter evidence only. Do not use it to calculate bonuses, determine flight eligibility or fill unknown official classifications. A later description/category pass may add inferred signals, but those must be a distinct provenance class and review gate.

### Character-specific bonuses

The proposed calculation boundary is sound: SDE traits and skill prerequisites are inputs, while the application computes only reviewed formulas. Active skill level is the current value; trained level is training progress. Fixed role bonuses, skill-only bonuses, and fitted statistics remain separate. Unsupported Dogma operations, stacking, subsystems, implants, heat, fleet effects, and conditional modes must remain unknown.

Recommendation: implement no formula merely because a trait text contains a percentage. Require a reviewed mapping to an operation, unit, source, and validation case. SDE inspection and a controlled comparison with official in-game display remain required before personalized values are called validated.

## Phase 0 decision status

| Area | Result | Gate |
|---|---|---|
| Spark/Hosting/Firestore cost | Supported in principle | Recheck quotas during deployment approval; no billing |
| Firestore Rules for browser | Supported | Rules emulator proof in Phase 1 |
| Apps Script privileged writer | Plausible, unproven | Synthetic IAM/REST roundtrip required |
| EVE SSO read-only sync | Protocol supported | Skills route/callback/snapshot proof passed; queue/attributes live payload proof remains |
| SDE importer | Supported with release pinning | Fixture importer and schema proof in Phase 2 |
| Academy coverage/fits | Incomplete evidence | Browser inventory and rights review required |
| Official Ship Tree | Not established by SDE alone | Separate hierarchy evidence required |
| Character bonus calculations | Intentional limited MVP | Trait mapping and controlled samples required |

## Recommended proof-of-concept after approval

1. Local synthetic Firestore Rules tests: owner read, owner personal write, snapshot write denial, other-user denial, default denial.
2. Private Apps Script synthetic writer: fixed project/database/path, server-side OAuth token, allowlisted payload, no client token response; verify IAM denial and success cases.
3. Mock EVE SSO callback tests: state replay/mismatch, PKCE verifier, JWT key rotation, issuer/audience/expiry/subject/scope checks, refresh rotation and redaction.
4. Official-page browser inventory for four Academy careers and Ship Tree evidence ledger.
5. Small SDE fixture importer: release manifest, JSONL/schema validation, typeBonus linkage, duplicate/missing-join rejection, deterministic output.

Approval required before any of these steps creates resources, deploys scripts, registers an EVE application, or connects an account.

## Sources

- [EVE SSO](https://developers.eveonline.com/docs/services/sso/)
- [ESI overview](https://developers.eveonline.com/docs/services/esi/overview/)
- [ESI rate limiting](https://developers.eveonline.com/docs/services/esi/rate-limiting/)
- [ESI best practices](https://developers.eveonline.com/docs/services/esi/best-practices/)
- [EVE Static Data downloads](https://developers.eveonline.com/static-data)
- [EVE Static Data documentation](https://developers.eveonline.com/docs/services/static-data/)
- [Firebase pricing plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)
- [Firestore pricing/free quota](https://firebase.google.com/docs/firestore/pricing)
- [Firestore REST authentication](https://firebase.google.com/docs/firestore/use-rest-api)
- [Apps Script web apps](https://developers.google.com/apps-script/guides/web)
- [Apps Script web-app access/execute settings](https://developers.google.com/apps-script/manifest/web-app-api-executable)
- [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas)
- [Apps Script Properties Service](https://developers.google.com/apps-script/guides/properties)
- [EVE Academy careers](https://www.eveonline.com/eve-academy/careers)
- [AIR Career Program](https://support.eveonline.com/hc/en-us/articles/5194673685148-AIR-Career-Program)
