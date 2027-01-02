# LifeCost

[简体中文](README.zh-CN.md) · [Acceptance report and screenshots](docs/foundation-acceptance.md) · [Remaining scope](TODO.md)

Foundation preview for design review. The automatic monthly/quarterly expense sample includes local settings, optional currency estimates and JSON backup. Overview, Items and Insights are placeholders. No example is inserted automatically.

## Try the sample
1. With Node 24, run `npm ci` then `npm run dev`. Open the printed address ending in `/LifeCost/`. For the development gallery append `gallery.html`. This entry is omitted from the production build and cache.
2. Choose **Add Expense**, name a fictional expense, choose a category and enter CNY 10800. Select **Quarterly**, choose an anchor and confirm. Review CNY 3,600.00 monthly, 43,200.00 annually and 118.36 daily. These are unrounded ratios displayed to currency precision. Upcoming dates are scheduled, never assumed paid.
3. Save, reload and edit via the pencil. Try closing a dirty editor and cancelling a child calendar. Use Settings to switch language/theme, export JSON or preview imports. An import with conflicting IDs blocks merge. Replacement erases existing local records after a second confirmation.
4. For offline testing run `npm run build` and `npm run preview`. Wait for **Offline Ready** in Settings before disconnecting. Development and preview origins have separate data. Check for updates in Settings, then reload explicitly. The first-ever visit needs network. Installation support varies by platform. A static app cannot guarantee reminders when closed.

## Privacy and durability
No accounts, telemetry, runtime CDN or remote data sync. Data stays in this browser profile's IndexedDB, display language and theme in localStorage. Clearing site data, private browsing, device loss or eviction may destroy records. Same-origin apps share the browser security boundary. JSON backups are unencrypted. Keep private off-device copies and verify them. A download alone cannot establish that a backup is safe.

## Development and deployment
Read [AGENTS](AGENTS.md), [architecture](docs/architecture.md) and [test strategy](docs/testing-strategy.md). Run `npm run check`, `npm test`, `npm run build`, `npm run verify` and `npm run smoke` or `npm run full`. Python Playwright setup is documented in the test strategy. Main pushes other than changes confined to root Markdown, `docs/**`, and root `LICENSE` automatically run the fast gate and publish dist to GitHub Pages after checks pass. Pull requests verify without publishing. Manually run **LifeCost Checks and Publish** on main with `full_validation` enabled for complete Chromium and WebKit regression before deployment. The deployment also compares live files with the published artifact. The [public preview](https://everyday-kit.github.io/LifeCost/) is for foundation design review; remaining product work still requires owner approval.

## Optional currency estimates

Choose **Settings → Preferences** to enable currencies, set entry and display
defaults, and choose Original, Converted or Mixed. The header changes the
display currency only. Estimates show missing coverage, observation dates and
old rates. Manual rates override only their selected direction. Automatic
updates are off by default. Refresh contacts Frankfurter with a fixed public
USD query, exposing ordinary network metadata including IP but no records.
Currency preferences and manual rates live in IndexedDB and JSON v2. The
reference cache is separate. [Catalog, terms and limits](docs/fx.md).
