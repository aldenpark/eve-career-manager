# Release and maintenance checklist

This project stays on Firebase classic Hosting and Firestore Spark. A release must not attach billing, enable Cloud Functions/App Hosting/Cloud Run/Storage, create a paid dependency, or export secrets. The owner reviews and performs deployment; this checklist is evidence, not an automatic deployment permission.

## Before accepting an SDE update

1. Run `npm run sde:check-updates` for a human-readable report, or `node tools/sde/check-updates.mjs --json` for machine-readable change data. It fetches only the official SDE manifest, compares the selected tables with `data/sde/manifest.json`, and never overwrites the pinned manifest.
2. Review release ID, build number, table versions, schema URLs, source/license notes and generated diff counts.
3. Import into a separate working tree or reversible branch. Run catalog, module, schema/join, unit, smoke and coverage checks.
4. Keep the previous generated catalogue and manifest until the replacement passes review. Do not publish a partial import.
5. Record the accepted release ID, retrieval date, reviewer, unknown/unmapped counts and rollback commit.

Exit code `2` from the update check means an update was detected, not that it was safe to import. The current pinned manifest remains the release source until an owner-approved change is merged.

## Backup and restore

- **Source and public data:** keep the last known-good Git commit/tag, `data/sde/manifest.json`, generated public catalogues, curated JSON, Firebase rules template and workflow configuration. Restore by checking out the known-good commit and rerunning the approved release workflow.
- **Public export guard:** before attaching a public release artifact, run `npm run release:validate-public -- --paths README.md docs packages/domain src tools data/curated apps/script`. It creates a deterministic SHA-256 manifest and fails on private paths, credential-shaped values or unsafe traversal. It is a guard only; it does not back up Firestore, Drive or Apps Script properties.
- **Firebase Hosting:** use the last known-good source commit and an owner-approved Hosting rollback. Verify the deployed bundle and root HTML cache headers after rollback.
- **Firestore private data:** do not assume managed backups, PITR, TTL deletion or restore are available on Spark. The app must preserve the last good character snapshot on a sync failure, but that is not a disaster backup. Any private export/restore feature requires a separate owner-approved, private Drive design and a restore test.
- **Apps Script:** source is recoverable from `apps/script` and clasp deployment history. Script Properties are intentionally not committed or exported to Git; restore requires the owner to re-enter/rotate private EVE and Google configuration and reauthorize before a sync is enabled.
- **Private exports:** never place character snapshots, refresh tokens, OAuth credentials or raw private payloads in Git, public Hosting, Sheets shared broadly, logs or issue comments. Confirm Drive sharing is owner-only before using any future export.

## Spark, quota and security gate

- Confirm Firebase Console still reports Spark and no billing account is attached.
- Check Hosting storage/transfer, Firestore reads/writes/storage and Apps Script/Drive/Sheets quotas against the current official limits before a release.
- Stop or reduce refresh/export work at quota risk; do not automatically upgrade billing. Preserve the last known-good state and show an owner-visible failure.
- Run typecheck, unit/smoke coverage, Rules tests, production dependency audit, CodeQL/Dependency Review where available, and secret/build scans.
- Review external source terms and licenses for SDE, Academy, community evidence, images and any generated redistribution. Unknown rights block publication.

## Evidence to attach to the release PR

Record the pinned SDE release, test commands/results, generated counts, source/license review, bundle sizes, quota/cost review, rollback commit and any unresolved owner-session checks. A passing CI run does not prove private Drive permissions, live EVE revoke, second-character consent or browser-rendered data.
