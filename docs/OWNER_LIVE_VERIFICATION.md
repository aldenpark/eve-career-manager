# Owner live verification checklist

This checklist covers the remaining owner-session gates for P5. It is evidence collection, not an automated deployment or a request to paste private data into GitHub. Record only aggregate counts, UI status labels, timestamps, and pass/fail results. Never record EVE access/refresh tokens, raw JWTs, raw scope lists, private Firestore payloads, or Apps Script properties.

## Preconditions

- Confirm Firebase Console still shows the Spark plan and no billing account is attached.
- Open the hosted app at `https://eve-career-manager.web.app/?view=characters` in a normal browser profile.
- Sign in with the approved Google account. Do not use a shared account or anonymous browser session.
- Have two EVE characters available only if the second-character consent test is planned. The second character must be owned by the same approved owner.
- Keep the existing owner-only Apps Script deployment and callback deployment unchanged. Do not create a new deployment, trigger, scope, or paid resource for this checklist.

## P5.6 queue rows and SP/ETA

1. Select the already-authorized character and click **Sync EVE data**.
2. Confirm the popup closes and the in-app result modal reports aggregate skills/SP plus safe queue and attributes status labels.
3. Open the Skills workspace and confirm the Training Queue is associated with the selected character.
4. For at least two visible rows, record only these UI values:
   - skill name and target level;
   - current/target progress;
   - remaining SP, when shown;
   - finish timestamp and ETA, when shown.
5. Confirm the displayed remaining SP is not the full level span when the character already has SP in that skill. The expected calculation is `levelEndSp - max(levelStartSp, currentSkillSp)`, clamped at zero.
6. If ESI returns no queue, confirm the UI says `empty`, `unavailable`, `denied`, `unknown`, or `failed` as appropriate. It must not show a fabricated queue, ETA, or zero value.

Acceptance: the queue rows belong to the selected character, use read-only ESI fields, show remaining SP/finish/ETA only when source fields exist, and preserve explicit unknown states.

## P5 multi-character switching

1. Sync character A and record its aggregate skill count/SP and one non-sensitive queue status label.
2. Use the existing EVE authorization flow to authorize character B. Do not overwrite or manually edit the token properties.
3. Refresh the character index, select character B, and sync B.
4. Confirm the character name, aggregate skill count/SP, snapshot freshness, queue status, and Skills workspace all change to B. A's skills, queue rows, status, and SP must not appear under B.
5. Switch back to A without syncing. Confirm A's previously stored snapshot is selected and B's data is not displayed.
6. Sync A again and confirm the selected-character result and Firestore path remain character-specific.

Acceptance: A and B have isolated token selection, snapshots, queue rows, freshness state, and browser selection. A failed or missing optional queue for one character must not change the other character's data.

## P5 disconnect/revoke

Revocation is a material account-state change. Run it only when the owner is ready to reauthorize that character.

1. Open the existing owner-only Apps Script management page and verify the intended character is selected before submitting **Revoke and disconnect**.
2. Confirm the page reports that EVE authorization was revoked and local token/ESI cache state was removed. Firestore history should be retained.
3. Return to the hosted app and refresh the character index. Confirm the revoked character is not presented as authorized/current and cannot start a successful sync.
4. Confirm another still-authorized character, if present, continues to load normally.
5. Reauthorize the revoked character through the normal EVE flow only if continued testing requires it, then run one sync and confirm a new valid snapshot is written.

Acceptance: revocation removes the selected character's refresh token and ESI cache, stops future sync for that character, retains historical snapshots, and does not revoke or display another character's credentials/data.

## Failed sync and last-good snapshot

Do not damage a production token just to force this test. Use the smallest owner-approved failure method available in the private Apps Script project, such as a temporary test-only upstream failure or an already-supported synthetic failure path. Restore the test condition immediately afterward.

1. Start with a known-good character snapshot and note only its displayed aggregate count/SP and freshness timestamp.
2. Trigger one controlled sync failure.
3. Confirm the result says sync failed and does not expose an ESI response body, token, or private diagnostic payload.
4. Refresh the hosted app. Confirm the last successful snapshot, skills, queue, and aggregate values remain available but are marked stale/failed rather than current.
5. Confirm the character index records failed attempt status without replacing the last successful snapshot pointer.
6. Remove the failure condition and run a normal sync. Confirm the character returns to a current/success state.

Acceptance: a failed sync never replaces or deletes the last good snapshot, never presents stale data as current, and never leaks secrets or raw upstream errors.

## Evidence to attach to the review

Use a short table in the PR or issue comment:

| Gate | Result | Safe evidence |
|---|---|---|
| Queue rows/SP/ETA | pass/fail/blocked | row count, aggregate SP, status labels, ETA presence |
| Character A → B → A | pass/fail/blocked | aggregate counts/SP and selected names only |
| Revoke | pass/fail/blocked | revoked status, index behavior, history retained |
| Failed sync | pass/fail/blocked | failed status, last-good values retained, recovery result |

If a gate is blocked, state the exact missing owner action or upstream response. Do not convert `unavailable` or `unknown` into `pass`.
