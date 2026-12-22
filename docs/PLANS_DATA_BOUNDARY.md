# Skill-plan data boundary

Reviewed 2026-12-21 against CCP's current public developer documentation.

## What the official interfaces support

| Data | Authoritative source | App treatment |
| --- | --- | --- |
| Character skill levels and per-skill SP | ESI character skills route, authorized through EVE SSO | Private Apps Script snapshot; active and trained levels remain separate from SP |
| Current training queue, finish times and queue SP fields | ESI character skill queue route, when the character grants the queue scope | Private read-only snapshot; unavailable, denied-scope and unknown remain explicit |
| Skill identity and direct prerequisites | Pinned CCP Static Data Export | Public generated catalogue and prerequisite graph |
| AIR, faction or other certified skill-plan membership | No public ESI/SDE contract identified in the official API Explorer, ESI documentation repository or Static Data guide | Do not label a plan official until a versioned source inventory and redistribution review exist |
| Personal plans | User-entered owner-only Firestore state with browser-local fallback | Allowed; only public SDE skill IDs, target levels, source labels, name and timestamp are stored |
| Writing a character's in-game queue or plan | No approved read-only contract | Not implemented |

The official SSO documentation describes consented character access and lists the authorization, token and JWKS endpoints, but it does not define a skill-plan inventory or queue-write endpoint. The official API Explorer is the current place to inspect the ESI specification. The Static Data guide documents skill requirements and Alpha restrictions, not AIR/faction plan membership.

## Decision

The Skill Planner may show three visibly different sources:

1. `Certified plans` stays an empty/source-gated state until CCP publishes a usable plan inventory or the owner supplies an approved, redistributable inventory.
2. `Personal plans` use the owner-only Firestore collection when the configured owner is signed in, with browser-local fallback and migration only into an empty private collection. They can use the pinned SDE prerequisite graph.
3. `Training Queue` remains an ESI read-only view; it must never be described as a plan catalog or written back to EVE.

If a future official plan inventory is found, it must be imported as a versioned fixture with source URL, retrieval date, plan/faction labels, skill list, review status and licensing notes. Community or in-client observations must be labelled as such and must not silently become official data.

## Official evidence

- [EVE API Explorer](https://developers.eveonline.com/api-explorer) — public ESI specification browser.
- [EVE SSO documentation](https://developers.eveonline.com/docs/services/sso/) — character authorization, scopes, token exchange and supported SSO endpoints.
- [Official ESI documentation repository](https://github.com/esi/esi-docs) — source repository for the developer documentation.
- [Using Static Data](https://developers.eveonline.com/docs/guides/staticdata/) — required-skill attributes, skill prerequisites and Alpha clone restriction data.

