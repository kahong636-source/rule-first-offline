# Offline verification — 2026-12-07 (Hong Kong)

- All 14 Node tests passed, including complete offline loading, incomplete downloads, cache repair, scope isolation, deliberate updates, built asset hashes, and existing checklist rules.
- Browser downloaded all 11 app assets and displayed **離線可用**.
- Verified a new release remains waiting until **更新版本** is clicked, and an existing check survives the update.
- Reviewed the offline badge and installation instructions at 820 × 1180 CSS pixels.
- Stopped the local HTTP server and independently confirmed `ECONNREFUSED`.
- Closed the app tab, opened a fresh tab at the same URL with the server still stopped, and verified the app loads from the offline cache.
- Checked the remaining required condition with the server off, reloaded, and verified both checks persisted.
- Used manual reset while the server was off and verified definitions remain.
- Physical iPad Safari/Home Screen installation is not tested here. The installation instructions require opening the Home Screen app online once and verifying it in Airplane Mode.

No browser test data is included in the deployable files. The original Sites project is not changed by this separate offline edition.

## Hosting compatibility and strategy controls — 2026-12-08

- All 16 Node tests passed after changing the index download to the canonical directory URL. Root and subpath hosting are covered; redirected login responses and mismatched HTML remain rejected.
- Rename and delete controls are now visible without entering edit mode. The existing deletion dialog names the strategy, warns that deletion cannot be undone, and focuses Cancel initially.
- Google provider connection test and permitted-account sign-in to the production checklist succeeded.
