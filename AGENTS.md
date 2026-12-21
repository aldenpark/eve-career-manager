# Repository instructions for Codex

## Non-negotiable constraints
- Personal single-user app, multiple EVE characters. No self-hosted production service, VPS, Docker server, always-on computer or paid dependency. Stay on Firebase Spark; never attach billing or upgrade to Blaze. Stop and ask Alden before any paid or account-changing operation.
- Respect the accepted frontend: React, TypeScript, Vite, desktop-first responsive, filters and Ship Bonus Encyclopedia are MVP. PWA is explicitly deferred.
- Keep character secrets server-side in an owner-only Apps Script project. Never expose EVE secrets, tokens, Google OAuth tokens or private characters in builds, logs, fixtures, Sheets or Docs. No permissive Firestore rules or public privileged endpoints.
- Preserve official terminology and source/version references. Do not fabricate ships, bonuses, group membership, official activity lists or fitting payloads. Separate official, community, inferred and personal evidence. Unknown is not zero or ineligible.
- Use active skill level for current bonuses; trained level for training progress. Separate fixed role bonuses, skill-only bonuses and full fitted stats; no claim to complete Dogma simulation.
- Work on one approved phase/task at a time; test before marking complete. Local dev servers/emulators allowed only for development.
- Do not deploy, authenticate real characters, create resources or change permissions without owner approval.

## Workflow
1. Read README and docs; consult DECISIONS and ROADMAP. Recheck official docs with date and links before touching external integrations.
2. State the task, dependencies, acceptance criteria and cost/security implications; document unresolved matters. For Phase 0, research only; present options and ask before implementing.
3. When approved, make minimal coherent changes; separate pure TypeScript domain functions from integration adapters and UI. Prefer strict typing, runtime schema validation, deterministic data transforms, pinned dependencies and lockfile.
4. Add unit, integration/security or UI tests as appropriate. Use synthetic fixtures for private character data. Never test live write operations against EVE. Respect ESI cache/rate headers.
5. Run actual tests/build and report exact results and limitations. Update affected docs and decision log. Do not mark validated on assumptions.
6. Use explicit deployment checklists and owner confirmation. Keep last known-good version and reversible changes.

## Expected future layout (not created yet)
apps/web/ (React); apps/script/ (private Apps Script via clasp); packages/domain/ (pure calculations, schemas, taxonomy); tools/sde/ (Node importer); data/curated/ (versioned mappings); tests/fixtures/ (synthetic and permitted public data); docs/adr/; firebase rules/config; CI workflows only after approval.
