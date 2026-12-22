# Release, rollback and recovery checklist

This checklist is for the personal Firebase Spark deployment. It does not enable billing, create infrastructure, or treat a local machine as production.

## Before a release

- Confirm the change is on a reviewed branch and the required pull-request checks are green: typecheck, unit and smoke coverage, Firestore Rules tests, production dependency audit, CodeQL when supported, and Dependency Review.
- Confirm the branch contains the intended generated SDE manifest and release-addressed catalogue. Run the offline catalogue validators; do not refresh SDE data during a release unless the manifest change is part of the reviewed PR.
- Confirm no private character snapshot, EVE token, Google credential, Apps Script property, service-account JSON, or `.env` file is tracked.
- Confirm Firebase remains on classic Hosting and Spark with no billing account attached. Stop if the release would require Functions, App Hosting, Cloud Run, Cloud Storage for Firebase, managed backups, PITR, or another billable service.
- Confirm the protected production environment still contains only the documented deployment secrets and that `CLASP_SYNC_DEPLOYMENT_ID` names the existing owner-only sync deployment, not the EVE callback deployment.

## Release path

1. Merge only after the required quality/security checks pass.
2. Let the protected `main` deployment workflow rerun release checks, render owner-only Rules, deploy Hosting and Rules, and redeploy the existing Apps Script sync deployment to its stable URL.
3. Verify the Hosting URL, root HTML cache behavior, Firebase owner sign-in, the Characters panel, and the read-only sync return link.
4. Perform one owner-authenticated sync only when the release needs live ESI verification. Record aggregate skill/snapshot status and optional queue/attribute status; never copy tokens or private payloads into the repository or issue tracker.
5. Record the Hosting release identifier, Apps Script version, SDE release/build, test run, and any known unavailable optional data in the deployment record.

## Rollback

- **Static site:** redeploy the last known-good source commit through the protected production workflow. Do not edit the hosted bundle by hand.
- **Firestore Rules:** restore the last known-good tracked Rules template and owner UID rendering, then deploy Rules through the same protected workflow. Re-run Rules tests before deployment.
- **Apps Script:** redeploy the last known-good Apps Script version to the existing sync deployment. Do not change the callback deployment or redirect URI as part of a rollback.
- **Generated SDE data:** restore the previous release-addressed catalogue and manifest from Git, then rebuild and validate the bundle. Never delete the previous generated release until the replacement is verified.
- **Character snapshots:** a failed sync must retain the last known-good snapshot. Do not delete private history to recover from a UI or optional-ESI failure.

## Recovery boundary on Spark

Firebase managed Firestore backups, point-in-time recovery and managed export/restore are not part of this Spark plan. This repository therefore makes no claim of an automatic production database backup. The current recovery guarantee is limited to retaining the last successful per-character snapshot, versioning public generated releases in Git, and providing a bounded owner-only JSON backup for personal fits and skill plans.

The Characters page's personal-library backup exports and restores only allowlisted fits and personal skill plans. Restore overwrites matching document IDs and retains records absent from the file; it never includes character snapshots, EVE tokens, queue data or official plans. This is not full private-data disaster recovery. Managed Firestore backups, PITR and full private export/import remain unavailable on Spark.

## Release evidence

Record these values after each production release:

| Item | Evidence |
|---|---|
| Source | merged commit and PR URL |
| Quality | workflow run and required check results |
| Hosting | release identifier and hosted smoke result |
| Firestore | Rules template/version and emulator result |
| Apps Script | version number and stable sync deployment ID |
| SDE | release, build and catalogue validator result |
| ESI | aggregate sync result; queue/attributes status if owner-tested |
| Cost | Spark/no-billing confirmation and any quota observations |

