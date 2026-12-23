# EVE Career Manager — project planning package
Firebase: project-1005848150522

Planning baseline: 2026-12-20. The repository includes the Phase 1 React/Vite scaffold and the approved classic Firebase Hosting deployment at https://eve-career-manager.web.app. No billing account is attached.

## Mission

A personal, browser-hosted EVE Online companion that explains ships by their actual bonuses and intended activities, retains EVE's ship hierarchy and the four official Academy careers, and uses your characters' trained and active skills to show realistic capabilities and training paths.

## Open in VS Code

1. Extract the ZIP; open the `eve-career-manager` folder in VS Code.
2. Optionally initialize private Git source control: `git init`. Never commit secrets or real character exports.
3. Open Codex in VS Code and use the next approved assignment below.
4. Review the research deliverables and approve the decisions before starting the implementation.

> Phase 0 research is complete. The approved vertical slice now has a Firebase Spark/classic Hosting release, owner-only Google access, private Apps Script EVE callback/sync, read-only skills retrieval, Firestore snapshot persistence, and browser readback. Continue only the next explicitly approved roadmap task; do not attach billing, expose secrets, or broaden the privileged endpoint.

## Stack

React + TypeScript + Vite, Firebase Hosting (classic Spark, not App Hosting), Firestore and Firebase Auth; private Google Apps Script for EVE SSO/ESI and Docs/Sheets; versioned static JSON generated from CCP's SDE. GitHub/private Git for code. Desktop-first responsive website; PWA later. Local machine is development only; no runtime dependency.

## Reading map

- [Requirements](docs/REQUIREMENTS.md) — functional scope and acceptance IDs
- [Architecture](docs/ARCHITECTURE.md) — boundaries, flows and decisions
- [Data model](docs/DATA_MODEL.md) — ownership, schemas, indexes
- [Data sources](docs/DATA_SOURCES.md) — research ledger and extraction
- [UI design](docs/UI_DESIGN.md) — agreed browser/dashboard wireframes and interactions
- [Solo activity advisor](docs/SOLO_ACTIVITY_ADVISOR.md) — source-backed solo activity guides, readiness gates and standing plan
- [Ship classification](docs/SHIP_CLASSIFICATION.md) — hierarchy and career mapping
- [Bonus taxonomy](docs/BONUS_TAXONOMY.md) — deferred supplemental mapping; current encyclopedia uses direct SDE traits
- [Calculation engine](docs/CALCULATION_ENGINE.md) — bonus, eligibility and skill plans
- [ESI integration](docs/ESI_INTEGRATION.md) — OAuth and sync
- [Google integration](docs/GOOGLE_INTEGRATION.md) — Docs, Sheets, Drive, Apps Script
- [Security](docs/SECURITY.md) — threat model and policy
- [Free-tier constraints](docs/FREE_TIER_CONSTRAINTS.md) — budget and quotas
- [Testing strategy](docs/TESTING_STRATEGY.md) — automated and live verification
- [GitHub quality and security](docs/CI_SECURITY.md) — CI, CodeQL, dependency review and Dependabot
- [Roadmap](docs/ROADMAP.md) — phased tasks and gates
- [Future extensions](docs/FUTURE_EXTENSIONS.md) — deferred features
- [Decision register](docs/DECISIONS.md) — approved and open architecture decisions

Personal use, independent of CCP/Fenris; verify third-party developer terms and asset permissions before publishing. Public static hosting does not imply public character data.
