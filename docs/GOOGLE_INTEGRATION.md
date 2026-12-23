# Google integration — private workspace

## Firebase
Create one classic Hosting/Spark personal project after approval. Choose Standard Firestore free database; no App Hosting, Cloud Functions, Storage for Firebase or billing account. Google sign-in, owner UID supplied only through private deploy-time configuration; bootstrap initial identity securely, deny all others. Public static JSON safe to fetch anonymously; personalized app data only owner. Use Firebase SDK for browser reads/writes allowed by rules. Owner-only Apps Script REST sync uses Google Identity OAuth/IAM if proof passes (see ARCHITECTURE). Do not confuse Firebase ID token and Google service authorization. Browser may open private script page for actions rather than API-fetch from SPA.

## Apps Script
Private standalone project using clasp and TypeScript compatible build/bundling. Manifest explicit limited scopes for external fetch, datastore REST and only required Docs/Sheets/Drive access. Verify actual supported OAuth scopes, GCP project linking and user consent. Prefer owner-only deployment; do not expose API executable publicly. Trigger daily sync and optional periodic curated-data check, owner launches manual sync. Owner sets credentials in script properties privately, never source. Use lock/trigger checkpoints and batched operations. Node CLI lives only in development; hosted script runs while PC off. Docs-bound sidebar/menu optional later, not required to share secret-bearing project.

## Sheets
User selects private Drive folder. Create spreadsheet for curated careers, activities, bonus taxonomy, source links, hull-to-activity tags and fitting metadata. Generated reference tabs read-only; editor tabs use headers/schema version and data validation lists. Keep source/evidence and stable keys. Batch values reads/writes and validate before exporting; show row-level errors. Use explicit import/publish flow: edit sheets -> validate diff -> generate versioned public curated JSON (exclude any personal notes/private fits) -> approved deploy. Owner chooses whether to publish curated categories or keep private. Avoid live per-card Sheets reads. Do not store EVE tokens, full raw SDE or mandatory duplicate character database. Optional non-secret private character exports are user-controlled.

### Validated reference-sheet contract

The pure contract in `packages/domain/reference-sheet.mjs` is the boundary for the future Apps Script adapter. It is schema version 1 and defines stable keys plus generated/editable status for each reference tab. It does not call Drive or Sheets and does not authorize an account operation.

- Imports fail closed for unknown tabs, missing or duplicate stable keys, invalid `sourceUrl` schemes and fields resembling tokens, credentials, JWTs or authorization headers.
- Canonical rows are sorted by stable key and object fields, so reordering a sheet does not create a false change. The adapter can compare `referenceRevision()` and skip an unchanged write.
- Generated tabs are replaceable outputs. Editable tabs retain stable keys and must pass validation before a diff is published.
- Character exports are outside this public reference contract; any private export needs a separate owner-approved schema and explicit Drive permissions.

The Apps Script-compatible planning boundary is now in `apps/script/reference-sheets.js`; `prepareReferenceSheetExport_()` produces changed/skipped tab plans using the same schema rules before any service call. The remaining P8 work is Drive/Sheets service wiring, private-folder selection, row-level service error reporting, and actual idempotent Docs/Sheets writes. Those require owner-session verification and are not performed by this PR.

## Docs
Create/update "EVE Online – Ship & Career Reference" in chosen Drive folder, with proposed tabs:
- Overview (careers, choosing ships, bonuses)
- My Characters (overview/skills/queue, optional private content)
- Explorer, Industrialist, Enforcer, Soldier of Fortune (subtabs: validated activities, ships, fits, progression)
- Ship Reference (Corvettes/Shuttles, Frigates, Destroyers, Cruisers, Battlecruisers, Battleships, Industrial, Capitals, Special as verified)
- Ship Bonus Reference (categories)
- Fitting Library (official, community, personal when selected)
- Skill Planner
- Sources & Updates (build, review and export timestamps)

Render concise tables, headings, source URLs, stable internal links where supported; split overlarge output, include selected subsets rather than full Dogma. Preserve manual notes in distinct section/tab. Update idempotently using stored document/tab IDs, avoid duplicate files and tabs; preview diff, validate before write. DocumentApp reads/actions on document tabs; Google docs confirms advanced Docs service/API needed to add/delete tabs (G11); verify specific batch request and nested support then use explicit tab IDs. If not working, create preconfigured tabs manually or fallback headings with owner approval. No arbitrary JS embedded in Docs. Script can optionally add a bound menu/sidebar; keep token project stand-alone/private.

## Setup/checklist (future, not executed)
Confirm Google account/Drive folder -> Firebase Spark project and Auth -> Firestore deny-default rules -> Apps Script project/clasp -> register EVE app/callback -> synthetic write/read test -> read-only consent and sync -> classic Firebase Hosting release -> Docs/Sheets export. Record project IDs only in private local config or safe deployment config. Inspect deployment permissions and nonbilling status on each deploy. Project IDs/public Firebase config are identifiers not secrets; security depends on rules. Classic Hosting release `eve-career-manager.web.app` was owner-approved and deployed on 2026-12-20; no billing account was attached.
