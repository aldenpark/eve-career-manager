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

On 2026-12-21, the Firebase web SDK and Firebase CLI were upgraded to resolve the production high-severity findings. On 2026-12-22, the remaining `@google/clasp`/`zod` finding was resolved without downgrading clasp: clasp remains at 3.4.1, while its nested Zod dependency is pinned to the patched 4.6.7 release through the root npm override. The lockfile now reports zero vulnerabilities for both the full audit and the production-only audit. `npm run test:clasp` starts the pinned clasp CLI and checks its help surface without credentials or network access.

The npm audit downgrade suggestion is intentionally not used. `@google/clasp@2.5.0` reintroduces the high-severity unsafe path-traversal cloning/pulling advisory [GHSA-hqjg-pww4-pcgq](https://github.com/advisories/GHSA-hqjg-pww4-pcgq). The retained clasp version is a development/deployment tool and is not shipped to the browser, but its dependency tree is still audited and must remain clean. Revisit the override when Google publishes a clasp release with a compatible patched Zod dependency; do not remove it or downgrade clasp without rerunning the complete audit and CLI smoke test.

## GitHub feature requirements

CodeQL and Dependency Review are free for public repositories. Private repositories require the applicable GitHub Code Security/Advanced Security entitlement. If the repository is private without that entitlement, the quality job and local `npm audit` remain usable, while those GitHub-managed security jobs cannot upload or evaluate results.

The public repository has GitHub Dependency Graph and vulnerability alerts enabled. Dependency Review depends on that graph; it is not a substitute for the local `npm audit` gate.

## Deployment workflow and credentials

`.github/workflows/deploy.yml` deploys only from `main` or an explicit manual dispatch. Pull-request approval and the required quality checks remain the merge gate; the deployment job does not run untrusted pull-request code with production secrets. It serializes production releases, uses the protected `production` environment, rebuilds and reruns the release checks, deploys only Firebase Hosting plus Firestore Rules, then pushes and redeploys the existing owner-only Apps Script sync deployment at its stable URL. It never creates a new Apps Script deployment or changes the callback deployment.

These GitHub Actions secrets are configured in the protected `production` environment:

| Secret | Purpose |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Google service-account JSON used through `GOOGLE_APPLICATION_CREDENTIALS` for the Firebase CLI |
| `FIREBASE_OWNER_UID` | Private build-time owner UID and Rules-rendering value |
| `VITE_EVE_SYNC_URL` | Existing owner-only Apps Script sync URL injected into the static build |
| `CLASPRC_JSON` | Contents of the owner’s clasp OAuth credential file; grants CI access to the Apps Script project |
| `CLASP_SYNC_DEPLOYMENT_ID` | Existing owner-only Apps Script deployment ID to redeploy; do not use the callback deployment ID |

These values are never committed or printed. The EVE client secret and EVE refresh token remain only in private Apps Script Properties. The checked-in Firebase web configuration and project ID are public Firebase metadata, not privileged credentials. Firebase CLI uses Application Default Credentials through `GOOGLE_APPLICATION_CREDENTIALS`, and clasp CI uses its documented `CLASPRC_JSON` credential flow. Rotate both credentials if exposed.

Firestore Rules use the `__FIREBASE_OWNER_UID__` marker in the tracked template. Render `firestore.rules.generated` with `FIREBASE_OWNER_UID` before a real deployment; tests use a synthetic owner automatically.

Sources:

- [Code scanning with CodeQL](https://docs.github.com/en/code-security/concepts/code-scanning/codeql/codeql-code-scanning)
- [Dependency review](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-review)
- [Dependabot version updates](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-version-updates)
- [Secure use of GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use)
- [Firebase CLI authentication and deployment](https://firebase.google.com/docs/cli)
- [clasp CI/CD with GitHub Actions](https://developers.google.com/apps-script/guides/clasp#cicd_for_apps_script_with_clasp_and_github_actions)
- [Zod oversized constrained collection advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)
- [clasp path-traversal advisory](https://github.com/advisories/GHSA-hqjg-pww4-pcgq)
