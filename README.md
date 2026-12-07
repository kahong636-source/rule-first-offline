# Trading Rules Check List — iPad offline edition

Repository: [kahong636-source/trading-rules-check-list](https://github.com/kahong636-source/trading-rules-check-list).

A separate offline version of the trading checklist. No analytics, market-data connection, or trade-history storage. All strategies and current checks remain in the browser or installed Home Screen app that created them. The hosted site is deployed to Cloudflare Pages with Cloudflare Access. Google sign-in with the permitted account has been verified; authentication is enforced by the host, outside this public app bundle.

Hosted address: [Trading Rules Check List](https://trading-rules-check-list.pages.dev/).

## Install on iPad

1. Open [the hosted website](https://trading-rules-check-list.pages.dev/) in Safari while online and sign in with the permitted Google account.
2. Share → Add to Home Screen. Keep **Open as Web App** enabled; name it **Rule First**.
3. **While still online, open the new Home Screen icon once.** Sign in again if prompted and wait until the badge says **離線可用**.
4. Create your strategies in that Home Screen version. Safari and the installed web app have separate storage; existing Safari settings are not copied automatically.
5. Turn on Airplane Mode, fully close the web app, and open it from its icon. Verify that the checklist loads and saves changes before relying on it.

After successful installation, the computer and Internet connection are not needed for normal use. Internet is needed for the initial download, repairs, and optional updates. Clearing website data, deleting the Home Screen app, or storage eviction can remove local settings or downloaded files. No export/import is included, as requested.

**Do not install by opening a downloaded HTML file in Files.** This edition needs an HTTPS origin once to register the offline cache. The downloadable ZIP is the deployable website/source package, not an iPad installer.

## Features

- Create, rename, and delete strategies; add/edit/order required and bonus conditions.
- Rename and **刪除策略** are visible on the main checklist. Deletion requires confirmation and removes that strategy and its conditions; **清空剔選** only clears ticks.
- Optional notes define exactly what a condition means.
- Required conditions determine completion independently of bonus conditions.
- No required conditions never reports ready.
- Manual reset clears only the current strategy's ticks; definitions and other strategies are preserved.
- Reloading and switching strategies preserve current ticks. Editing a condition requires fresh confirmation for that item.
- All runtime assets and Home Screen icons are local, precached, and hash-verified.
- Updates wait for the user's **更新版本** action or for the old app to fully close.
- The visible offline badge verifies that every required asset exists in the active cache.

## Publication and authentication

This repository is **public**, as requested on 2026-12-07. It contains app code and the generic `5m ORB` example, not browser settings or login credentials. Anyone can inspect and copy this source.

Cloudflare Pages builds the `main` branch using `node scripts/build.mjs` and publishes only `dist`. Cloudflare Access covers the production hostname and its wildcard deployment subdomains. The application selects Google as its only identity provider and an exact-email allow policy; the email address, OAuth client settings, and secret are kept out of this repository. Saved configuration and live Google login with the permitted account have been checked.

A static GitHub Pages website cannot enforce server-side access control. The legacy manual GitHub Pages publishing workflow has been replaced with build/test checks to avoid creating a separate unauthenticated deployment.

For hosting with Cloudflare Pages, `dist/_headers` supplies additional HTTP security headers. All production and preview addresses must receive the intended access policy before the installation link is delivered. OAuth secrets must remain in the provider/host configuration and must never be committed to this repository. These headers alone do not enable authentication.

An installed offline copy can run without a network login; server-side revocation cannot erase that cached copy. Protect the iPad itself with its device lock. Browser storage is local and unencrypted by the app, and is not currently separated by Google account. See [SECURITY-REVIEW.md](SECURITY-REVIEW.md) for review scope, changes, and testing limits.

## Development

Node.js 22 or newer; no npm dependencies.

```sh
npm run build
npm test
npm start
```

Build again after changing any file in `dist/`; it refreshes the precache hashes and worker version. Preview uses `http://127.0.0.1:4173` (a secure development origin). Set `RULE_FIRST_PORT` to use a different port. App icons are committed; to regenerate them on Windows, run `scripts/generate-icons.ps1`.

## Offline architecture

The worker caches only its explicit app assets, with cache names scoped to the Pages path. It downloads the index page from the canonical directory URL to avoid static-host redirects, while retaining the explicit index cache key and expected hash. It never reads or deletes localStorage. A release is fetched and SHA-256 checked before writes, incomplete installs never report ready, and caches of other apps are preserved. Cache hits work without contacting the server. The app can diagnose missing offline assets and redownload them without clearing strategies.
