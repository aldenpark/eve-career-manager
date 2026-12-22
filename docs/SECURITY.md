# Security requirements and threat model

## Assets / boundaries
Public web shell, static game assets and curated public data are deliberately non-secret. Private assets: Google UID, character IDs/skills/queue/attributes, plans/fits/preferences, generated documents, OAuth client secret, refresh/access tokens, script OAuth token. Browser untrusted; Apps Script privileged owner process; EVE and Google external services. One owner only; no public multi-user features.

| Threat | Required control |
|---|---|
| Anonymous/other Google user accessing data | Deny by default; fixed owner UID plus path ownership, field rules; no wildcard permissive rules; test direct REST/SDK |
| Browser changes synced skills or connection identity | Rules deny writes to ESI snapshots/connection records; user writes only validated own preferences/plans/fits |
| Public privileged GAS endpoint/CSRF | MYSELF deployment, Google owner authentication, expiring one-use OAuth/form state; disconnect uses POST after a private management page, no cross-origin fetch dependency, no proxy accepting arbitrary targets |
| OAuth code interception/replay | exact registered HTTPS redirect, PKCE where supported, state/owner binding, one-time exchange and official EVE SSO token verification with issuer/audience/expiry checks |
| Secret leakage | private script properties, no shared editors, no tokens in Firestore/Docs/Sheets/static JS, local files/logs/URLs; redaction and scans |
| Token theft/rotation race | lock, atomic replacement, limited scopes, owner-only revoke/disconnect form, local token/cache cleanup; avoid unnecessary access token persistence |
| IAM overreach | Firestore REST Google OAuth bypasses rules; least available IAM and explicit owner/collection allowlist, no client-controlled project/path; separate app environment |
| Script property access through collaborators | owner-only script and Drive; PropertiesService is access-controlled configuration, not dedicated vault; restrict project editors |
| XSS or malicious fit/source data | render strings as text, sanitize supported markup, no unsafe HTML/eval, validate URL scheme/host and untrusted import size/schema; security headers/CSP tested |
| Third-party dependencies | lockfile, review provenance/licenses, dependency audit; avoid executing scraped scripts, use reviewed crypto |
| Quota abuse | auth before expensive operations, rate/cache/budget caps, limit request size and selectors, no public write paths |
| Private data in build/repo/exports | synthetic fixtures, .gitignore plus secret scans, explicit include lists, separate public/private outputs, owner-only Docs sharing |
| Corrupt/malicious upstream dataset | checksum, trusted HTTPS, ZIP path traversal and decompression bounds, schema + referential checks, quarantine unknown mappings |
| Unauthorized or accidental deployment cost | Spark only; stop if billing prompt; explicit owner release approval and rollback |

## Access policy
Every Firestore request must prove owner UID, and for private child paths match owner. Define per-collection rules, field type/size checks, no owner UID changes, no arbitrary sync fields; all other paths deny. Client reads own snapshots, writes personal records only. Admin script uses Google OAuth/IAM, independently validates mutation paths and payload; no service account key in source. Test auth failure and cross-character data mixing; "single-user" is not an excuse for open rules. Auth redirects and return URLs allowlist; use only official EVE login. Separate SSO authorization and app authorization.

## Data minimization & lifecycle
Request only skills/queue/attributes scopes confirmed needed; no other account info or EVE password. Default keep latest + small bounded history; deletion semantics explicit with no automatic TTL billing. Manual deletion/cleanup scheduled within quotas. Export private guides only at owner request and use Drive private permissions. Disconnect clears local tokens and ESI cache state, revokes upstream where available, stops trigger for character; offer separate removal of history and generated copies. Backups are opt-in owner-controlled private non-secret exports. Audit redacted status, no raw headers or JWT. If leaked, revoke EVE app/character permissions, rotate secret, review IAM and Drive shares, invalidate public releases, inform owner.

## Release gate
No credential or real skill data in ZIP/fixtures. Security Rules emulator deny tests; validated private GAS webhook/callback and IAM; rejection cases tested; dependency/secret scans; confirm no billing, no privileged endpoint exposed. Any unverified auth bridge blocks production personal data. Do not lower safeguards to meet schedule.
