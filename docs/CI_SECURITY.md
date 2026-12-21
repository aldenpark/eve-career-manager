# GitHub quality and security gate

The repository now has one GitHub Actions workflow at `.github/workflows/quality-security.yml` and a Dependabot configuration at `.github/dependabot.yml`.

## What runs

- Every push to `main`, pull request, weekly schedule, or manual dispatch runs TypeScript typechecking, unit and smoke coverage checks, Firestore Rules emulator tests, the production build/smoke test, a blocking `npm audit --omit=dev --audit-level=high` check, and a visible advisory audit for development dependencies.
- Unit coverage uses `c8` over the exercised domain/SDE modules and the ship-eligibility predicate, with minimum thresholds of 95% statements/lines, 95% functions, and 80% branches. The smoke check requires the bundle-contract test itself to execute at least 95% of its statements/lines/functions and 80% of its branches.
- The smoke test is intentionally a built-bundle contract check; it does not claim browser-rendered React coverage. A future Playwright gate can measure browser coverage when browser E2E is approved and added.
- CodeQL analyzes JavaScript/TypeScript and GitHub Actions workflow code for vulnerabilities and code-quality findings when the repository is public or has the applicable GitHub Code Security entitlement. It is gated by repository visibility so a private Free repository skips unsupported hosted analysis.
- Pull requests run GitHub Dependency Review and fail when a changed dependency has a high or critical vulnerability.
- Dependabot checks npm and GitHub Actions dependencies weekly. Minor and patch updates are grouped; major updates remain separate reviewable pull requests.

The workflow uses least-privilege permissions and pins GitHub Actions to full release commit SHAs. Dependabot updates the SHA and release comment together.

## Current baseline

On 2026-12-21, the Firebase web SDK and Firebase CLI were upgraded to resolve the production high-severity findings. The current lockfile reports zero high-severity findings when development dependencies are omitted. The full audit still reports a high-severity `@google/clasp`/`zod` advisory in development tooling; npm's suggested downgrade is not accepted because it introduces a separate high-severity clasp path-traversal advisory. That development finding remains visible in CI and Dependabot alerts, but does not block the production release gate.

These findings are not proof that the hosted browser bundle is exploitable: the remaining findings are in development and emulator tooling, and npm's dependency graph includes packages that are not shipped to the browser. Production high-severity findings remain release-blocking; the remaining development finding requires a separate upstream remediation review.

## GitHub feature requirements

CodeQL and Dependency Review are free for public repositories. Private repositories require the applicable GitHub Code Security/Advanced Security entitlement. If the repository is private without that entitlement, the quality job and local `npm audit` remain usable, while those GitHub-managed security jobs cannot upload or evaluate results.

The public repository has GitHub Dependency Graph and vulnerability alerts enabled. Dependency Review depends on that graph; it is not a substitute for the local `npm audit` gate.

## Deployment credentials

The quality workflow needs no credentials. A future Firebase Hosting deployment workflow must receive its deploy credential and build-time owner configuration through GitHub Actions secrets or environment-scoped variables; neither belongs in the public repository. The EVE client secret and refresh token remain only in private Apps Script Properties. The checked-in Firebase web configuration is public Firebase project metadata, not a privileged credential.

Firestore Rules use the `__FIREBASE_OWNER_UID__` marker in the tracked template. Render `firestore.rules.generated` with `FIREBASE_OWNER_UID` before a real deployment; tests use a synthetic owner automatically.

Sources:

- [Code scanning with CodeQL](https://docs.github.com/en/code-security/concepts/code-scanning/codeql/codeql-code-scanning)
- [Dependency review](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-review)
- [Dependabot version updates](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-version-updates)
- [Secure use of GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use)
