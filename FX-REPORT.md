# P0.FX acceptance · 2027-01-02

LifeCost 270102-023 · [production](https://everyday-kit.github.io/LifeCost/) · [release revision](https://github.com/Everyday-Kit/LifeCost/commit/c70be7dbd72224983cadcc14e6bb45597db19499) · [Actions](https://github.com/Everyday-Kit/LifeCost/actions/runs/53259855610)

## Scope

| Stage | Outcome |
| --- | --- |
| FX0 | Audited SIX and Frankfurter. Added a single optional endpoint exception to AGENTS. |
| FX1 | Frozen precision reference. 155 ISO currencies, 4 regional codes and 8 optional payment assets, plus 114 archive-only codes. Exact fractions through final display. |
| FX2 | Strict JSON v1 read and v2 write, revision-checked atomic saves, manual conflicts and explicit replacement. Imports cannot activate networking. |
| FX3 | Opt-in daily batch, abort and backoff, cross-tab reservation, 30 UTC days in isolated storage. No bundled prices. |
| FX4 | Common toolbar selector before language and Settings. General and Preferences, bilingual catalog search, independent entry/base choices, three modes, manual date picker and refresh. |
| FX5 | Monthly and quarterly sample, mixed-date and partial summaries, original row access and preview. Other work remains in [TODO](TODO.md). |

Read [provider and scale audit](docs/fx.md), [portable schema](docs/data-schema.md), [control catalog](docs/component-catalog.md) and [design system](docs/design-system.md). No wallet, trading, investment, ledger, item CRUD, chart, CSV or historical-rate feature was introduced. Placeholder pages share the global selector and have no totals to convert. The existing general date-entry prerequisite remains open.

## Verification

- Node 24.24.0, clean lockfile install, npm audit including development tools (0 vulnerabilities), strict type check, 21 tests in each of America/New_York and Asia/Shanghai, build, verify and Chromium quick smoke passed. No change to dependencies, worker scope, budget or publishing rules.
- Full browser gate passed all 21 suites in each engine (Chromium 158.0.8127.0 and WebKit 26.5). Includes Gallery, keyboard, simulated touch, high contrast, date picker, storage rollback, v1 migration, duplicate restore, cross-tab conflicts, unavailable storage, failed and successful SW upgrades, offline boot/edit and footer. Reviewed widths from 320 to 1280 CSS px. The 320px header initially wrapped. Tightened layout gaps and added a same-row assertion.
- FX checks cover all allowed payment scales, synthetic four-place scaling, tiny ETH and BTC, directed rates, depeg, identity, reciprocal, crossing, thresholds, old or missing legs, duplicate, excessive, malformed and truncated payloads, 429, 503, cancellation timeout, cache quota, 30-day rotation and concurrent access. Verified localized names for all active codes in both engines. Checked opt-out, reconnect eligibility, anonymous GET arguments, no requests on base switches, exact unchanged records, disabled USDT editability, manual override, all three modes and another tab changing base during a draft.
- Public review used a disposable browser context. No user records were needed. Both engines read 200 rows over HTTPS from the actual Pages origin. The USD response was 12,627 bytes with Access-Control-Allow-Origin wildcard. Of the 167 eligible codes, only VED lacked a USD rate. Retain original or supply a dated manual rate.

## Performance

Compared 5875b4e with 270102-023 on the same local host. Bytes are from the release verifier. Inventory excludes the worker itself.

| Measure | Before | After | Change |
| --- | ---: | ---: | ---: |
| JavaScript gzip | 20,303 | 29,046 | +8,743 |
| CSS gzip | 4,540 | 4,657 | +117 |
| Seven assets, raw | 93,474 | 115,811 | +22,337 |
| Seven assets, gzip | 51,224 | 60,080 | +8,856 |

The JS limit remains 153,600 bytes gzip. The entire module graph stays available offline. No provider round trip gates first render. Five clean contexts per engine, 390 × 844, median milliseconds. Next frame is a paint opportunity.

| Engine | Navigation to usable | Add handler | Add to next frame |
| --- | ---: | ---: | ---: |
| Chromium | 57.2 → 46.6 | 36.5 → 22.3 | 45.5 → 27.6 |
| WebKit | 174 → 185 | 17 → 20 | 221 → 142 |

WebKit startup rose 11 ms in this sample. These small samples include host and browser noise. No mobile latency guarantee. No physical iOS, mainland China route, screen reader, private-mode eviction or standalone installation certification. First installation needs a working origin. A cold FX cache can show originals and manual estimates only. Some reference dates lag by days and underlying series may change. Archive scales describe the versioned application representation, not every historical issuance.

## Publication

GitHub Actions run 53259855610 passed verify job 164936152958 and Pages job 164936488731. The deployed-artifact check verified all eight files. A separate fetch compared the HTML, manifest, two PNG icons, SVG, JavaScript, CSS and service worker byte for byte against the local production build, with 8/8 matches. Both live engines reported 270102-023 and the worker at /LifeCost/sw.js. In each engine the actual Refresh Rates action returned HTTP 200, accepted 165 of 166 possible nonidentity legs and displayed the separate fetch timestamp.

Chromium reopened the public page offline with the last fetch intact after configuring the workspace proxy CA in a temporary browser profile. The initial unconfigured profile could not load the worker certificate. No deployment or application trust changes were made.

WebKit's built-in offline emulation returned an internal navigation error, and inspector route blocking intercepted navigation itself. A second independent live check cut the disposable browser's network connection after installation. The reload returned HTTP 200 with from_service_worker=true and retained the last successful FX fetch. Both engines also passed the full local dead-origin regressions. Physical devices remain untested.

After verification, only completed P0.FX work was removed from TODO. All other unchecked tasks and the P1–P3 section were compared against 5875b4e. The temporary FX log is retired. Documentation-only closeout keeps VERSION unchanged.
