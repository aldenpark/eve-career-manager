# Architecture

## Proposed baseline

```mermaid
flowchart TD
  SDE[Official SDE] --> Build[Versioned Node import/build]
  Academy[EVE Academy / curated sources] --> Sheets[private Google Sheets]
  Sheets --> Build
  Build --> Hosting[Firebase Hosting: React + immutable public JSON]
  Browser[Owner browser] --> Hosting
  Browser --> Auth[Firebase Google sign-in]
  Browser -->|Firebase ID token / Rules| FS[Firestore private owner data]
  Browser -->|top-level navigation| GAS[Owner-only Apps Script page]
  GAS -->|server-side code exchange + refresh| SSO[EVE SSO]
  GAS -->|read-only cached GET| ESI[EVE ESI]
  GAS -->|Google OAuth / IAM REST, proof required| FS
  GAS --> Docs[private Google Docs / Drive]
  GAS --> Sheets
```

The static site is publicly fetchable; only the private data is authenticated. Never include private data in the static bundle. Auth gate protects workflows but is not the data security boundary. Firebase Auth and EVE SSO serve distinct purposes. Browser domain functions compute current/max/next bonuses and eligibility locally from public versioned data plus read-only character snapshots. No dedicated computation server required.

## Preferred integration (open proof-of-concept)
Avoid assuming cross-origin browser fetch to Apps Script works (redirects, CORS, Google session cookies and preflight are potential blockers). Instead the SPA opens a private Apps Script web app as top-level navigation. Deploy owner-only (MYSELF) and execute as deploying user, same owner Google account. From that private page connect EVE, manually sync, disconnect, and generate reference docs. Scheduled triggers use the same private project. Browser reads resulting Firestore data through its own Firebase session. Link back to fixed app URL; never return tokens or character content in query strings. Confirm callback URL accepted by EVE and works through Google login/redirects; no public privileged handler.

Apps Script uses script OAuth with datastore scope and owner IAM to call Firestore REST. The REST documentation supports Google OAuth and IAM access, but actual Apps Script consumer-project token, scope, API enablement and Spark permissions must be proven. Treat this channel as privileged (rules bypass). Use fixed configured database/project and owner UID, allowlisted writes, validate payloads. No credentials file or service-account key. Do not accept arbitrary user paths from request parameters.

Fallback if private callback or write bridge fails: investigate supported Apps Script OAuth callback (registered URL, one-use state, account identity), private standalone script, Google-authenticated private UI and owner-mediated snapshot JSON import to Firestore. Manual import is a temporary reduced-capability path, not fulfillment of scheduled sync. Consider Apps Script-hosted private Web UI only as an alternative requiring approval if Firebase integration cannot be safely completed. Do not make endpoint public or enable billing as a workaround.

## Components
- Web routes and reusable filter chips, tables/cards, encyclopedia and fit pages; repository interface for static data and Firestore; no complex logic in view components.
- Domain: pure TypeScript schemas, eligibility graph, bonus evaluators, evidence rules, query/sort, fitting parser, skill planning.
- SDE tools: streaming extraction of JSONL/YAML if required, normalize and validate IDs, hash/version shards, build release manifest, compare versions.
- Apps Script: private auth/SSO, ESI sync, Sheets validation, Docs rendering, task scheduler. Bundle compatible modules for Apps Script; no dependence on Node runtime APIs in GAS.
- Firebase security rules, owner configuration, Hosting cache headers and SPA route rewrites, Auth Google provider. Firebase emulator for local tests only.
- Build pipeline: local development and optionally approved quota-conscious GitHub Actions; static builds deploy only after validation and explicit confirmation. A scheduled SDE check may report a new build rather than automatically deploying. No persistent local runtime.

## Data consistency
Manifest pins SDE build, taxonomy version, generated schema, content hashes, source review date. Release all bundles at once; client loads manifest first and only matching shards. Immutable filenames long cache; manifest revalidate. Firestore character snapshots keyed by sync revision, atomic pointer publish after complete validated write. Character selection and snapshot revision drive derived cache; no storing exhaustive per-character ship bonus tables. Sheets curated data is authoritative for edited mappings; export reviewed version, never silently overwrite manual work. Docs are read-oriented generated output with manual notes separated.

## Recovery
Last known-good static release, snapshot and export retained; failed sync/import shows state and timestamp. Backoff and checkpoint batch tasks; prevent overlapping triggers with locks. App remains useful for public ship data when offline from ESI, or unavailable auth. No PWA/service worker initially. Review alternatives and unresolved decisions in DECISIONS.md.
