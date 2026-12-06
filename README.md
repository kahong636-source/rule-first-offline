# Trading Rules Check List — iPad offline edition

Repository: [kahong636-source/trading-rules-check-list](https://github.com/kahong636-source/trading-rules-check-list).

A separate offline version of the trading checklist. No analytics, market-data connection, or trade-history storage. All strategies and current checks remain in the browser or installed Home Screen app that created them. Google sign-in for the hosted installation is pending configuration; the current app bundle does not claim to enforce authentication.

## Install on iPad

1. Open the published HTTPS installation URL in Safari while online. A production URL is pending hosting and Google sign-in configuration.
2. Share → Add to Home Screen. Keep **Open as Web App** enabled; name it **Rule First**.
3. **While still online, open the new Home Screen icon once.** Wait until the badge says **離線可用**.
4. Create your strategies in that Home Screen version. Safari and the installed web app have separate storage; existing Safari settings are not copied automatically.
5. Turn on Airplane Mode, fully close the web app, and open it from its icon. Verify that the checklist loads and saves changes before relying on it.

After successful installation, the computer and Internet connection are not needed for normal use. Internet is needed for the initial download, repairs, and optional updates. Clearing website data, deleting the Home Screen app, or storage eviction can remove local settings or downloaded files. No export/import is included, as requested.

**Do not install by opening a downloaded HTML file in Files.** This edition needs an HTTPS origin once to register the offline cache. The downloadable ZIP is the deployable website/source package, not an iPad installer.

## Features

- Create, rename, and delete strategies; add/edit/order required and bonus conditions.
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

Google sign-in requires an identity-provider configuration and a suitable host. A static GitHub Pages website cannot enforce server-side access control. The included GitHub Pages workflow remains manual and has not been run; publishing it directly would expose an unauthenticated copy of the app. Do not present that copy as protected by Google sign-in.

For hosting with Cloudflare Pages, `dist/_headers` supplies additional HTTP security headers. All production and preview addresses must receive the intended access policy before the installation link is delivered. OAuth secrets must remain in the provider/host configuration and must never be committed to this repository. These headers alone do not enable authentication.

An installed offline copy can run without a network login; server-side revocation cannot erase that cached copy. Protect the iPad itself with its device lock. Browser storage is local and unencrypted by the app, and is not currently separated by Google account. See [SECURITY-REVIEW.md](SECURITY-REVIEW.md) for review scope, changes, and pending authentication checks.

## Development

Node.js 22 or newer; no npm dependencies.

```sh
npm run build
npm test
npm start
```

Build again after changing any file in `dist/`; it refreshes the precache hashes and worker version. Preview uses `http://127.0.0.1:4173` (a secure development origin). Set `RULE_FIRST_PORT` to use a different port. App icons are committed; to regenerate them on Windows, run `scripts/generate-icons.ps1`.

## Offline architecture

The worker caches only its explicit app assets, with cache names scoped to the Pages path. It never reads or deletes localStorage. A release is fetched and SHA-256 checked before writes, incomplete installs never report ready, and caches of other apps are preserved. Cache hits work without contacting the server. The app can diagnose missing offline assets and redownload them without clearing strategies.
