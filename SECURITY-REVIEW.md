# Privacy and security review — 2026-12-07

## Scope and result

Reviewed the static app, storage/state handling, user-input rendering, offline worker, build and local preview scripts, deployment workflow, and the two existing repository commits (initial README and initial app upload). No embedded passwords, access tokens, private keys, real trading records, or user-created browser strategies were found in that reviewed content. This is a source review and targeted verification, not a guarantee against every vulnerability or a production penetration test.

The source repository is public by the owner's request. Authentication for the hosted installer is not configured yet. No authenticated production deployment has been verified.

## Data and network behavior

- Strategies and current ticks are stored under `rule-first.checklist.v1` in localStorage on the device. There is no trade history, cloud sync, analytics SDK, or external font/CDN dependency.
- App code makes same-origin requests for its own static assets. The offline worker caches only the explicitly listed app files and never uploads or caches user settings.
- The repository includes only a generic `5m ORB` example. Local browser QA data is not included in the deployable files.
- A future Google login will disclose normal identity/authentication information to Google and the chosen access provider. It must not upload strategy content. Hosting providers may retain ordinary request metadata such as IP addresses.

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

## Known limits and pending release checks

- localStorage is not encrypted by the app. Anyone with access to the unlocked device/browser can read it. It is currently one local workspace, not per-Google-account storage.
- Public source can be copied and run elsewhere regardless of the deployed site's login policy.
- A cached offline copy does not revalidate a server session on each use. Revoking online access cannot remotely erase it. Requiring fresh online authentication every time conflicts with indefinite offline use.
- Do not place OAuth client secrets, access tokens, email allowlists, or account credentials in public frontend files. Do not mistake a frontend-only login screen for server-side authorization.
- Before releasing the authenticated installation link, configure the allowed Google identities and check unauthenticated, allowed, denied, expired-session, direct-asset, and alternate-hostname access. Also test iPad Safari and the Home Screen app, updates after session expiry, and offline reopening.
- Google authentication and live hosting-header enforcement remain untested until the external account configuration is complete.
