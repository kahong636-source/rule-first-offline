# Rule First — iPad offline edition

A separate offline version of the trading checklist. No account, backend, analytics, market-data connection, or trade-history storage. All strategies and current checks remain in the browser or installed Home Screen app that created them.

## Install on iPad

1. Open the published GitHub Pages HTTPS URL in Safari while online.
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

## GitHub Pages

This repository is **private**, as requested. At setup on 2026-12-07, GitHub displayed **Upgrade or make this repository public to enable Pages**. No Pages installation URL has been published. Keep the repository private; an eligible account plan or another approved HTTPS host is needed to publish the installer.

When Pages is available, select **Settings → Pages → Source: GitHub Actions**, then **Actions → Publish offline checklist → Run workflow** on `main`. The included manual workflow builds, tests, and deploys `dist/`. It does not attempt deployment automatically while Pages is unavailable.

A private repository does not make a normal GitHub Pages website private. A no-login installation website is accessible to anyone with its address. User-created strategies and ticks stay on the iPad and are never uploaded. All app paths are relative, so a project URL such as `https://USERNAME.github.io/REPOSITORY/` is supported.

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
