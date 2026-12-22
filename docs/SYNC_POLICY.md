# Character synchronization policy

Status: manual refresh is the implemented default. No Apps Script trigger is created by the application or by this repository.

## Current behavior

- The hosted app starts an owner-authenticated, read-only sync through the private Apps Script deployment.
- The sync preserves the last known-good snapshot when an attempt fails and reports only aggregate/status metadata to the browser.
- Skills and attributes are synchronized when their ESI scopes and endpoints are available. The optional training queue remains explicitly unavailable or unknown when it cannot be read.
- A user may refresh manually from the Characters panel. The application does not promise periodic freshness.

## Why scheduling is deferred

Google Apps Script installable triggers always execute under the account that created the trigger. They are also subject to per-user quotas and execution limits, and a trigger failure is not a browser-visible error; Apps Script reports failures through its execution/failure notification mechanisms.

That behavior is acceptable only after the application has a complete policy for:

1. which authorized characters are included in a run;
2. how concurrent runs are locked and how a failed character is isolated;
3. how ESI cache headers, rate limits and Apps Script quotas bound the work;
4. how stale data and failed runs are surfaced to the owner; and
5. how the owner disables or recovers the trigger.

The current sync entry point selects a requested or active character. It is not yet an approved multi-character scheduler, so creating a trigger now could refresh the wrong character or hide a partial run.

## Future scheduling gate

Scheduling may be reconsidered as an owner-approved, private Apps Script operation after the multi-character run contract and observable failure policy are implemented and tested. Any future trigger must:

- run only in the existing private Apps Script project;
- reuse the read-only ESI adapter and existing cache/error boundaries;
- use a lock and bounded per-character work;
- preserve last-known-good snapshots;
- expose redacted run status without logging tokens, JWTs, raw scopes or private payloads; and
- include a documented disable/recovery procedure.

No Firebase billing, Cloud Function, Cloud Run service, paid scheduler or always-on server is part of this policy.

## Official references

- [Installable Triggers](https://developers.google.com/apps-script/guides/triggers/installable) — trigger ownership, time-driven behavior, restrictions and failure handling.
- [Quotas for Google Services](https://developers.google.com/apps-script/guides/services/quotas) — Apps Script quotas and execution limits.

