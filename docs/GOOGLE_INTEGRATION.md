# Google integration — private workspace

## Firebase
Create one classic Hosting/Spark personal project after approval. Choose Standard Firestore free database; no App Hosting, Cloud Functions, Storage for Firebase or billing account. Google sign-in, owner UID supplied only through private deploy-time configuration; bootstrap initial identity securely, deny all others. Public static JSON safe to fetch anonymously; personalized app data only owner. Use Firebase SDK for browser reads/writes allowed by rules. Owner-only Apps Script REST sync uses Google Identity OAuth/IAM if proof passes (see ARCHITECTURE). Do not confuse Firebase ID token and Google service authorization. Browser may open private script page for actions rather than API-fetch from SPA.

## Apps Script
Private standalone project using clasp and TypeScript compatible build/bundling. Manifest explicit limited scopes for external fetch, datastore REST and only required Docs/Sheets/Drive access. Verify actual supported OAuth scopes, GCP project linking and user consent. Prefer owner-only deployment; do not expose API executable publicly. Manual sync is the current default; no trigger is created until the multi-character run, quota, stale-state, failure-notification and disable/recovery contract is approved. Owner sets credentials in script properties privately, never source. Use locks and bounded checkpoints if scheduling is later approved. Node CLI lives only in development; hosted script runs while PC is off. Docs-bound sidebar/menu optional later, not required to share secret-bearing project.

## Sheets
User selects private Drive folder. Create spreadsheet for curated careers, activities, bonus taxonomy, source links, hull-to-activity tags and fitting metadata. Generated reference tabs read-only; editor tabs use headers/schema version and data validation lists. Keep source/evidence and stable keys. Batch values reads/writes and validate before exporting; show row-level errors. Use explicit import/publish flow: edit sheets -> validate diff -> generate versioned public curated JSON (exclude any personal notes/private fits) -> approved deploy. Owner chooses whether to publish curated categories or keep private. Avoid live per-card Sheets reads. Do not store EVE tokens, full raw SDE or mandatory duplicate character database. Optional non-secret private character exports are user-controlled.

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
