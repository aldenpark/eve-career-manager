# Private Apps Script adapter draft

This folder contains the source for the private P1.4 Apps Script adapter. Credentials, tokens, the owner web entry point, and real character data remain outside the repository.

Before use, an owner-only Apps Script project must be created and configured with private Script Properties. `FIREBASE_PROJECT_ID` means the string project ID, not the numeric project number:

- `FIREBASE_PROJECT_ID=eve-career-manager`
- `OWNER_UID=<Firebase owner UID>`

`writeSyntheticSnapshot()` is the only write entry point. It writes a synthetic document through the Firestore REST API using the server-side Apps Script OAuth token and the `datastore` scope. It rejects non-allowlisted collections, mismatched owner IDs, and invalid document IDs.

Required proof before deployment:

1. Create the private script only after owner approval.
2. Run the synthetic write against the approved Firestore project.
3. Confirm the browser can read the resulting synthetic document through Rules.
4. Confirm arbitrary paths and non-owner paths fail.
5. Delete the synthetic document and record the result.

Status: the owner manually ran `writeSyntheticSnapshot()` and `deleteSyntheticSnapshot()` successfully on 2026-12-20 after reauthorizing the script. Browser readback through the deployed Rules also succeeded for `synthetic-test` on 2026-12-20. The owner-only web deployment was verified online: `?action=sync` refreshed EVE skills, wrote a versioned Firestore snapshot, and returned only aggregate sync metadata. The anonymous callback deployment remains separate.

`doGet()` accepts only the one-time state/code callback, exchanges the code server-side, and returns a fixed completion message. It never returns tokens. The web-app executes as the owner and is anonymous only so EVE can redirect to it; invalid or expired state is rejected.

`getEveAuthorizationStatus()` reports only configuration/authorization booleans. It never returns secrets or character data.

`getEveGrantedScopes()` is an optional low-level diagnostic. It decodes only the refreshed access-token `scp` claim documented by EVE SSO and returns scope booleans/counts without logging character IDs, raw scope names or the token. The normal owner-only sync now performs the same check automatically, persists only `granted`, `not-granted`, or `unknown` scope-status values in the private snapshot/index, and exposes those statuses to the Firebase UI. The sync also classifies an optional queue HTTP 403 as `denied-scope` and a post-refresh 401 as `unavailable`, without returning response bodies.

The owner-only deployment accepts `?action=sync` and runs `syncEveSkillsSnapshot()`. The public anonymous deployment remains callback-only for EVE SSO.

The owner-only deployment also accepts `?action=authorize` and `?action=disconnect&characterId=<numeric-id>`. Authorize starts the existing EVE OAuth flow without returning a token. Disconnect first shows a one-time Apps Script confirmation form and performs the removal through `doPost`; it removes only the selected character's private Apps Script refresh token, marks its Firestore character index `connectionStatus=disconnected`, and deliberately retains historical snapshots. EVE-side application revocation is not claimed by this route because the official SSO documentation does not define a revocation endpoint; revoke the app from EVE account access if that is required. A missing character index during disconnect is allowed for a token that was authorized before its first sync. An unidentified legacy single-character token is retained rather than guessed to belong to the requested character.

The approved owner-only deployment was updated to Apps Script version 19 on 2026-12-21 by the merged-main production workflow. Its stable URL was preserved; no new deployment, trigger, scope, or account resource was created. Version 19 contains the per-skill SP serializer, queue-progress support, and automatic safe scope-status classification.

The current branch adds `lastSyncAttemptAt` and `lastSyncStatus` to the private snapshot/index schema. A successful sync records `success`; a hard failure records `failed` on the existing character index with a Firestore update mask, preserving the last successful snapshot pointer. This branch change is not deployed yet.

The current branch also stores each authorized EVE refresh token under `EVE_REFRESH_TOKEN_<characterId>` and records the last authorized character as `EVE_ACTIVE_CHARACTER_ID`. The callback derives the character ID from the exchanged access-token subject; the browser passes only the selected numeric character ID in `?action=sync&characterId=...`. Apps Script selects the matching token, verifies the refreshed token subject matches the request, and refreshes that same per-character token on a 401. A legacy single `EVE_REFRESH_TOKEN` is migrated only after its character identity is derived. This multi-character change is local and not deployed or live-tested with a second character.

The cache state machine and failure handling passed local synthetic tests covering 200, fresh reuse, 304 reuse, cache-loss recovery, one 401 token refresh, refresh-budget enforcement, and 429 `Retry-After` extraction. A direct Apps Script execution-API smoke run was attempted with the existing clasp identity but Google denied function execution before the function ran (`Unable to run script function. Please make sure you have permission to run the script function.`). The owner-only web URL also redirected curl and the available browser session to Google sign-in because no owner session is available here. An owner-authenticated web sync on 2026-12-21 refreshed skills and attributes; the optional queue result was `unavailable`, so no queue payload is claimed.

The local owner test completed a real EVE authorization-code exchange on 2026-12-20. The Apps Script callback was also verified successfully on 2026-12-20; its refresh token remains in private Script Properties. The online owner-only sync route was verified on 2026-12-20 without returning tokens or character data in the response. The 2026-12-21 owner sync returned aggregate status only; no token or raw character payload was recorded.

`readEveSkills()` refreshes the private token, calls only `GET /characters/{character_id}/skills/`, validates `total_sp` and `skills[]`, and logs only character ID plus aggregate counts. It does not write ESI data or return tokens. The sync adapter also handles queue and attributes with explicit availability states; attributes refreshed in the owner sync, while the queue remains unavailable and its payload is not live-verified.

Use the normal Firebase `Sync EVE data` action; it runs the scope check as part of sync and displays the safe result. Run `getEveGrantedScopes()` only when diagnosing an inconsistency. If the app shows `not-granted`, reauthorize EVE and sync again. If it shows `granted` but the queue is still unavailable or denied, the registered EVE client or consent needs review; do not weaken the read-only adapter. Do not paste tokens, character IDs, raw scope lists or private payloads into project files or logs.

The ESI adapter identifies itself as `EVE Career Manager/0.1.0`, sends conditional `If-None-Match` requests keyed by character, endpoint, and compatibility date, and refreshes the EVE token once per sync after a 401. A `max-age` response may be reused briefly; otherwise a 304 reuses the private Apps Script Cache body. ETags are small Script Properties, while response bodies stay in bounded Cache Service values and are never placed in Firestore solely for caching. If the short-lived body cache is gone when ESI returns 304, the adapter performs one unconditional GET. It does not retry 429/420/5xx inside the execution; it returns/logs a redacted retry/error-limit message and leaves the next attempt to a future manual run. Manual refresh is intentional: the adapter does not create a trigger until the scheduling gate in `docs/SYNC_POLICY.md` is approved and implemented.
