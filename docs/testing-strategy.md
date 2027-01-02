# Verification

Use Node 24, npm ci, npm audit --audit-level=low, npm run check, npm test and npm run build. Audit the complete lockfile, including dev dependencies; do not bypass unresolved findings with --force or --omit=dev. Prefer targeted security patches, preserve exact pins and lockfile integrity, and verify builds and offline updates after dependency changes. Run pure tests without a DOM. Exercise real IndexedDB and failure injection in disposable browser contexts. Prefer accessible roles and stable data-testid values over translated text or brittle DOM paths. Use injected dates and fictional fixtures. Review new tokens or shared controls first in the gallery, update contract and affected geometry assertions together.

Fast gate includes production asset checks and Chromium smoke. Full gate also exercises WebKit, gallery matrix, keyboard, storage, offline and upgrades. Run independent checks even after failures. Desktop engines cannot validate phone keyboards, voice output, storage eviction or standalone installation. Compare initial gzip bytes from build, total cache bytes, cold navigation to usable page and event to next paint opportunity in clean local browser contexts. Never compare against the empty scaffold as a performance improvement.

Run npm run dev and open /LifeCost/gallery.html (development only). Use 320, 360, 390, 430, 768 and 1280 CSS px. With Python Playwright + browser binaries installed, bash scripts/browser.sh starts both local servers. Set CHROME for a custom Chromium executable. CAPTURE=1 regenerates review images in docs/review from fixed fictional inputs. Inspect changes with both themes and languages before committing baselines. Keep exact geometry checks. Never approve screenshot changes automatically.

Python 3.12 setup for browser gates
```sh
python3 -m pip install playwright==1.62.0
python3 -m playwright install --with-deps chromium webkit
npm run smoke
npm run full
```

Run after building. Smoke uses Chromium shell and sample. Full runs independent suites per browser and reports failures together. Diagnostic screenshots stay in ignored artifacts. Main pushes automatically publish after the fast gate unless all changes are confined to root Markdown, `docs/**`, and root `LICENSE`; production assets under `public/**` remain build inputs; pull requests only verify. Manual dispatch defaults to the fast gate; enable `full_validation` for both engines and the full local regression before publication. Both release modes compare live bytes with the deployed artifact; physical-device and live offline reload checks remain separate. Use the local full command for review without publishing. The production preview uses 4173, dev gallery 5173, fixtures also use ephemeral loopback ports. HTTP 503 with no-store simulates a dead origin even on engines with unreliable offline emulation. Upgrade tests build throwaway release fixtures without modifying VERSION. Run pure tests under TZ=America/New_York and TZ=Asia/Shanghai for civil-day changes. See [baseline](foundation-acceptance.md).

Settings regression covers one-row backup and release controls at normal mobile widths, selected-segment border color, storage counts and data size, equal dialog padding, explicit check/download states and no-zoom viewport policy. Physical browser accessibility overrides remain outside automated verification.

Focus regression checks the 2px inset ordinary control outline and the 2px outer select outline, invalid-color precedence, restoration after correction, stable geometry, contrasting filled controls and visually neutral navigation/modal focus anchors. Verify touch focus on physical iOS separately. Check the exact TimeAtlas default border tokens, contrasting text/focus, and the separate high-contrast boundary palette; default pale borders are a documented visual trade-off, not a WCAG 3:1 boundary claim.

## Selection and settings

Run npm run full after the build. To repeat individual checks use bash scripts/browser.sh followed by choices, calendar_ui or settings_ui. The development gallery includes grouped icons, disabled and invalid choices, overflow labels, free and restricted text, duplicate names, nested inputs and a 9,000-year range. Exercise pointer and touch, an in-progress composition followed by completion, keyboard navigation and focus, visible selection, scrolling and resized viewports. Use option IDs for assertions and real clicks for selection. Assert both standard and WebKit-prefixed selection behavior where supported.

Verify numeric bounds and constrained years, leap days and cancellation against the parent draft. Check all nine update states at all six widths in both languages, including label weight, button height, alignment and overflow. Exercise week preference fallback, pinning, language changes, denied storage, offline reload and Home/End across the new year. Automated composition and viewport changes approximate only part of physical keyboard behavior. See [acceptance](select-acceptance.md) for evidence and limits.

## UI acceptance and regression

Run `node scripts/ui-audit.mjs` at both revisions using the same script and lockfile tool versions. Count authored CSS separately from the production bundle. Repeated pairs are review leads. Review matched selectors, states and theme conditions before merging. Record the denominator, exceptions and source revision.

`npm test` runs the architecture checks and negative fixtures along with domain and contrast tests. TypeScript and the already locked PostCSS parser are development tools. The build uses pinned MPL-2.0 resvg WASM for deterministic installer fallbacks without a system graphics dependency. No renderer is sent to clients. Run verify on a stable build and do not rebuild dist under a running offline test.

- Run `bash scripts/browser.sh ui_matrix` for the full width × language × theme product in Gallery, computed typography, heights, clipping, increased contrast, Chromium forced colors and branding at 16/32px. Check selected and invalid states through choices and calendar_ui.
- Run `bash scripts/browser.sh footer` for real no-change, unavailable-origin, corrupt-install, retry, activation, icon and offline cache paths. Pair it with upgrade for dirty tabs, the old verified cache, unrelated caches and persistence. No faked progress. Keep the origin and each test context disposable.
- `npm run full` includes these checks. Playwright composition events, viewport changes and Linux WebKit do not certify a physical phone, its keyboard, screen reader or home-screen installation. Live inventory checks compare deployed bytes separately from local offline and failure injection.

## FX checks

Run `bash scripts/browser.sh fx_browser` after building, or use full which
includes it. Isolated fixtures cover browser-local names, settings,
throttling, cross-tab reservation, manual precedence, expired crypto legs,
quota and timeout, rollback, 30-day retention, keyboard, offline reload,
and a second tab changing base while editing. Cross-check the [audit](fx.md)
independently of fixtures with a credential-free browser GET from Pages.
Never make CI or domain tests depend on an external rate feed.

## P0 release

Run bash scripts/browser.sh product for offline precision, reassignment, adjustments, disposal, drills, conflicts, manual overdue and prepaid flows. The full suite also injects quota failures, exercises the pilot DB and an unknown newer database, rejects a damaged worker installation and reloads every route after a verified upgrade with real records. Retain a copy of the previously published build outside dist for a separate cross-release check. Test on disposable origins and verify that an offline edit persists. Check the production version, worker scope and every published file separately.

### UI follow-up

Run ui_matrix for text bounds against the exposed value area and listbox, including selected four-letter codes, and installer source identity. Run category_upgrade against a disabled origin for v2 replacement, v4 deletion, export, re-import and reload. Include fx_browser for the footer, request deduplication and rate failures while a draft remains open. Confirm all generated PNGs have transparent interior and perimeter samples during verification. Rebuild the previous deployment in a separate directory for the real-version transition. Keep original bytes and compare browser snapshots before and after an offline edit.

### Expense types

Run `bash scripts/browser.sh expense_types` for offline suggestions, draft retention, independent totals, the four-type layout matrix and conflict-aware legacy restore. Run `npm test` for the full category mapping, exact regrouping, historical wire formats and the 2 MiB boundary. Check the previous production worker with a rent record under a non-housing category, a deposit, distinct contract and service dates and an occurrence override. Before saving, compare stored data with the old snapshot and exported data with the normalized snapshot. Then edit offline and reload. For multi-tab upgrades, let both tabs finish registering the previous build before making the new build available.

### P1

Run npm run full after building. The lifecycle and historic_rates checks cover offline create/confirm/correct/skip/undo, future revisions, calendar, ICS, simulation isolation, CSV, v6 replacement and opt-in CORS request shape. Run bash scripts/browser.sh history_cache for cache eviction, cancellation and multi-client reservations. Use python3 tests/history_scale.py and python3 tests/history_matrix.py for the disposable 3,653-row IndexedDB and localized 320–1280px cases. Keep the previous 270102-044 dist outside the build tree. In a disposable runner pass that Path as baseline to upgrade(p, baseline) from tests/upgrade.py. Exercise both engines with an open dirty second tab. Compare normal and failed releases. Use live GET only for an explicitly selected public test day. Hardware acceptance remains separate.

## P2

Run the Node suite under both specified zones, including refinements.test.mjs. The combined 1/5/10-year samples use the same P1 workload plus 20 daily items, 40 warranties and 20 presets. Compare UTF-8 bytes and validate both directions. Run npm run full against an immutable build. The refinements and refinement_scale fixtures exercise real controls offline, ICS, v7 replacement, 73,060 tuples, 40+2 pagination and a single bulk commit with stale revision, quota and abort injection. Keep prior assertions and the 150 KiB all-chunk limit.

Repeat history_cache, history_matrix and history_scale. For a cross-release upgrade build the previous production revision separately. Pass its absolute dist Path to upgrade(page, baseline) and update the expected old version when the production baseline changes. Let both clients finish registration against the old bytes before serving a new worker. Verify corrupt candidate rejection, dirty-tab data, exact installed version, offline route reload, public scope and per-file digests. Use two independent calendar parsers outside application dependencies. Retain P0.9 for real phones, accessibility and calendar clients.

Run python3 tests/preset_review.py for the additional offline category-default, preset isolation, reassignment and confirmed bulk deletion checks in both engines.
