# Cost policy: $0 recurring hosting

Hard requirement: personal account, no self-hosted production, no required paid subscription, no billing activation or paid overages. Local machine used for development/build only. No automatic downgrade/upgrade or cloud resource creation without user approval. Google quotas can change; check current docs before every new integration. Prefer service refusal/throttling over any charge.

## Verified reference allowances at review (2026-12-20)
| Service | No-cost allowance / behavior | Design |
|---|---|---|
| Classic Firebase Hosting | 10 GB stored releases; 10 GB/month CDN transfer; Spark can block deploys/disable serving when quota exceeded | Immutable compressed shards, lazy images, prune releases, track CDN usage |
| Firestore Standard | one free database/project; 1 GiB stored; 50k reads, 20k writes, 20k deletes per day; 10 GiB outbound/month | snapshots/shards, cache, bounded history, no always-on listeners |
| Firebase Auth | ordinary social sign-in supported without payment; method-specific limits apply | Google only, no paid SMS |
| Apps Script | consumer per-user quotas and execution limits; stop/error on exhaustion | batch, short runs, daily triggers and checkpoint |
| Docs/Sheets/Drive | consumer storage and API quotas | small curated tables/private exports; avoid duplicate large data |
| ESI/SDE | public developer resources with limits/terms | honor cache and versioning |
Sources G1–G10, E7–E10 in DATA_SOURCES. Firebase Spark shuts off/throttles products at applicable limits; budget alerts are not spending caps. Connecting a billing account auto-upgrades Spark; don't do it. Firestore managed backups/restore/PITR/TTL deletes require billing. Do not rely on Cloud Storage for Firebase, Functions, App Hosting, Cloud Run, paid BigQuery, Secret Manager or managed schedulers. BigQuery Sandbox/Colab/Looker Studio are optional future research, not dependencies.

## Planning budgets (not measured)
Assume one user, five characters, daily data refresh; max 500 Firestore reads/day typical session, <100 writes/day target excluding initial setup, <100 MiB private storage, <1 GiB Hosting storage retained, <2 GiB transfer/month. Estimate actual sizes from build: e.g. 10 MiB cold dataset × 30 full reloads = 300 MiB/month before UI/images; aim selective shards <5 MiB common navigation, cached repeats. Limit serialized snapshot and write count; use batched/sharded skills, no per-skill reads on every ship page. If thresholds exceeded, reduce history or chunk size, optimize query patterns and verify usage. Do not claim observed performance until measured.

Apps Script Phase 0 verify consumer execution time, daily URL Fetch, triggers runtime, properties read/write, size limits, Docs/Sheets operations. Record exact limits and reserve at least 50% margin; cap triggers, external fetches and retries. No bulk SDE processing inside Apps Script; import on demand during development (or optional explicitly approved free CI/Colab batch). PC may be off during ordinary operation. Update discovery can be hosted while build/deploy is manual if no safe automated free runner.

## Deployment checks
- Console Spark, no Cloud Billing account; use only one free Firestore DB.
- Confirm Hosting classic, expected transfer/storage, prune old releases; do not deploy source raw SDE.
- No billable APIs or infrastructure declared in manifests, no Cloud Functions.
- Inspect actual reads/writes/size and GAS execution logs after pilot.
- Add soft thresholds 50/75/90% where measurable; stop batches or lazy-load at caps, show quota state. Do not promise real-time quota APIs if unavailable.
- No auto-enabling billing via setup/CLI. On quota breach preserve last known-good, pause and notify owner. Free service may be temporarily unavailable; this is accepted rather than incurring cost.
