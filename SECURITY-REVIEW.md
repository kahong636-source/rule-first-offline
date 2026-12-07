# Privacy and security review — 2026-12-07

## Scope and result

Reviewed the static app, storage/state handling, user-input rendering, offline worker, build and local preview scripts, deployment workflow, and the two existing repository commits (initial README and initial app upload). No embedded passwords, access tokens, private keys, real trading records, or user-created browser strategies were found in that reviewed content. This is a source review and targeted verification, not a guarantee against every vulnerability or a production penetration test.

The source repository is public by the owner's request. The static app is deployed to Cloudflare Pages. Cloudflare Access configuration covers the production hostname and wildcard deployment subdomains, with an exact-email allow policy and Google selected as the sole identity provider. Google authentication and access to the checklist with the permitted account have been verified.

## Data and network behavior

- Strategies and current ticks are stored under `rule-first.checklist.v1` in localStorage on the device. There is no trade history, cloud sync, analytics SDK, or external font/CDN dependency.
- App code makes same-origin requests for its own static assets. The offline worker caches only the explicitly listed app files and never uploads or caches user settings.
- The repository includes only a generic `5m ORB` example. Local browser QA data is not included in the deployable files.
- Google login shares normal identity/authentication information with Google and Cloudflare Access. It does not add any strategy upload to the app. Hosting providers may retain ordinary request metadata such as IP addresses.

## Controls checked and improvements made

- Dynamic strategy names, factor labels, notes, and identifiers are HTML-escaped before being interpolated into markup. No `eval`, dynamic function execution, or user-controlled external resource URL was found.
- Added a restrictive Content Security Policy: local scripts/styles/assets only, no inline scripts, no eval, no forms submitting to other services, no plug-ins, and no HTML base URL changes.
- Replaced the inline-styled progress bar with a native progress element, so inline styles are not required by the CSP.
- Added `Referrer-Policy: no-referrer` in the page.
- Added Cloudflare-compatible HTTP headers for CSP `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, and disabling camera, microphone, location, payments, and USB. These server headers are only effective when the host actually applies them; GitHub Pages does not interpret `_headers`.
- Added ignore rules for common environment-secret, private-key, and local Cloudflare configuration files. Ignore rules do not remove already committed secrets; none were found in the reviewed commits.
- Offline releases use SHA-256 asset checks and preserve the last usable cache on failed downloads. This checks release consistency; it does not defend against a compromised hosting account replacing both the app and worker.
- Local preview binds only to `127.0.0.1`, resolves paths within `dist`, and has no upload/write endpoint. There are no npm runtime dependencies.

## Verification

- All 14 existing Node tests passed after the security changes.
- Browser tests entered HTML/script payloads in a strategy name, factor label, and textarea note. All appeared as literal text; no injected image, event attribute, or script element appeared.
- Reload preserved both the hostile text safely and the selected checkbox. Native progress updated correctly.
- Browser reported the app as offline-ready with the CSP enabled. No browser warning/error was recorded during these interactions.

## Deployment checks — 2026-12-08

- Cloudflare Pages successfully built and deployed the reviewed app. GitHub integration is restricted to this repository.
- Unauthenticated production, deployment-preview, and direct `app.js` navigation reached Cloudflare Access instead of app content.
- The saved application configuration selects only Google, covers both production and wildcard deployment hostnames, and uses an exact-email allow rule. No allowlist, OAuth credential, or dashboard export was added to the repository.
- The Google provider connection test succeeded, followed by a successful Google login to the production checklist with the permitted account. An initial dashboard/live configuration discrepancy cleared before these successful checks. The OAuth secret was entered by the owner directly into the provider dashboard and was not copied into the workspace or repository.
- A live offline-install failure exposed the host's redirect from `index.html` to the directory URL. The worker now downloads the canonical directory page, with the original hash and redirect-rejection checks retained. All 16 Node tests pass, including canonical root/subpath hosting, rejection of authentication redirects and unexpected HTML, and existing checklist behavior.
- Replaced the legacy manual GitHub Pages publishing workflow with read-only build/test checks. Cloudflare remains the deployment host.

## Known limits and further device checks

- localStorage is not encrypted by the app. Anyone with access to the unlocked device/browser can read it. It is currently one local workspace, not per-Google-account storage.
- Public source can be copied and run elsewhere regardless of the deployed site's login policy.
- A cached offline copy does not revalidate a server session on each use. Revoking online access cannot remotely erase it. Requiring fresh online authentication every time conflicts with indefinite offline use.
- Do not place OAuth client secrets, access tokens, email allowlists, or account credentials in public frontend files. Do not mistake a frontend-only login screen for server-side authorization.
- Unauthenticated access, permitted-account Google login, direct assets, and a deployment hostname were tested. Denied-account login, expired sessions, live hosting-header enforcement, and updates after session expiry have not been exercised end to end. The exact-email policy was inspected; no other account was used for testing.
- Physical iPad Safari/Home Screen installation remains a device check: open the Home Screen app online, wait for **離線可用**, then close and reopen in Airplane Mode before relying on offline use.
