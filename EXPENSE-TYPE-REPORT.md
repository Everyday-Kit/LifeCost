# P0 expense type acceptance · 270102-044

Baseline [270102-038](https://github.com/Everyday-Kit/LifeCost/commit/3c7f2c017b5602bc1127593f20996a67a986c929) on main. Scope covers expense entry, discovery, presentation, grouping and migration. The P1–P3 plan is unchanged.

## Decisions and evidence

- **E0–E1** The previous domain, backup validator, editor and filter enumerated three codes. Overview described all non-subscriptions as fixed. [One definition](src/domain/expense-types.ts) now drives the four codes, validation, selectors and grouping. Categories are customizable purposes. Types describe business nature. A housing contract can represent rent, but any category can use any type. Bills remain planned estimates. There is no settlement or historical price ledger.
- **E2–E3** A new draft suggests by stable category ID until the first manual type change. Existing records start pinned. Unknown and custom IDs suggest Other. All 15 defaults have explicit test expectations. The editor moves existing roots and relabels one Pure Select, preserving input identity, USD amounts, linked deposit, contract dates, service expiry, quarterly cycle, notes and renewal choice. No second form, date entry path or new styles. Advanced terms stay accessible and relevant populated fields open automatically.
- **E4** JSON v5 uses the same scale table and database v2. Read v1–4 on a private copy, translating only rent to contract before validation and conflict comparison. Retain the prior v1–3 category extension and respect v4 deletions. Writes validate and compare revisions before committing the whole snapshot atomically. Aborts leave old bytes and revision intact. Offline import checked identical records, conflicting purpose, confirmed replacement and repeated reload. CSV emits canonical codes. Examples use available categories without recreating missing ones.
- **E5** Lists, details, search, filters, Overview and Insights use the localized vocabulary. Each breakdown partitions eligible commitments once. All totals still use the existing exact fractions, integer minor units and FX valuation. Ending soon is explicitly included. Four housing records produced CNY 10.00 by purpose and CNY 1.00, 2.00, 3.00 and 4.00 by type. A fractional test checked exact regrouping before rounding. No change to recurrence, corrections, deposits, valuation or payment semantics.
- **E6** Updated AGENTS, both READMEs, domain rules, schema, component catalog, product structure and design guidance. Package files, CSS, storage transactions, money, schedule, cost and FX engines are unchanged. The shared field exposes its existing caption so a detached label can be updated without document queries. CSS audit at both revisions counted 176 rules, 560 declarations and 90 tokens, with zero literal violations or repeated selector/property combinations.

## Verification

- Node 24.24.0, clean npm ci, full lockfile audit with zero findings, strict TypeScript, architecture checks, production build, inventory verification and Chromium smoke passed. All 32 tests passed in each of Asia/Shanghai and America/New_York.
- Browser matrix covered Chromium 158 and WebKit 26.5, 320, 360, 390, 430, 768 and 1280 CSS px, English and Simplified Chinese, light and dark. Four form variants across these combinations produced 192 layout checks. Offline tests covered all four create, edit, detail, search and filter paths, manual pinning, date picker use, conflict handling, backup and restore.
- The initial full command passed 71 of 72 suites. A WebKit two-tab upgrade timed out waiting for Check Updates. The fixture now registers both tabs against the previous release and checks for a real waiting worker before activation, including when the browser discovers it in the background. The targeted upgrade passed in both engines. A complete WebKit repeat passed 36/36, alongside Chromium 36/36. Damaged-install rejection, cross-tab draft preservation and offline reload checks remain in force.
- A separate offline test in both engines grouped USD 1.01, USD 2.02, CNY 3.03 and JPY 404 under Housing with four distinct types. A manual USD → CNY rate of 7 yielded a partial CNY 24.24 estimate by purpose and in Overview. Type subtotals were CNY 7.07, 14.14 and 3.03 plus JPY 404 with a missing-rate warning. The stored records stayed identical.
- Upgraded the previous production build to this build through the service worker in both engines. A quarterly rent record in Software kept CNY 1,234.56, a CNY 78.90 deposit, Jan 1–31 contract, Jan 25 service expiry and a one-day occurrence override. The stored snapshot remained unchanged on first offline read. The exported v5 business data differed only by type. An offline edit persisted through reload.
- A 1,362,081-byte fixture with 2,500 expenses mounted 40 initial rows, totaled CNY 62,500.00 and found the last row by search in both engines.

## Performance

Seven precached resources, excluding the worker itself. Same lockfile and 150 KiB gzip JS budget. No dependency changes.

| Bytes | 038 | 044 | Change |
| --- | ---: | ---: | ---: |
| JS gzip | 46,271 | 47,244 | +973 |
| CSS gzip | 4,889 | 4,889 | 0 |
| Inventory raw | 160,475 | 162,682 | +2,207 |
| Inventory gzip | 75,947 | 76,920 | +973 |

Cold profiles at 390 × 844 on a local server, seven runs per build per engine with alternating order. Medians in milliseconds, 038 → 044.

| Engine | Navigation to Add action | Open editor synchronously | Click to next frame opportunity |
| --- | ---: | ---: | ---: |
| Chromium | 57.4 → 62.9 | 25.8 → 24.6 | 33.3 → 31.6 |
| WebKit | 219 → 218 | 23 → 22 | 196 → 170 |

The Chromium cold median rose by 5.5 ms. These short desktop samples include scheduler variance. The last column measures a requestAnimationFrame opportunity. Physical display latency was outside this test.

## Release

Published [270102-044](https://everyday-kit.github.io/LifeCost/) from [9739d2c](https://github.com/Everyday-Kit/LifeCost/commit/9739d2c727e464abe34a3688cebc45f92f22d5a7) on January 2, 2027. [Actions run 53273801907](https://github.com/Everyday-Kit/LifeCost/actions/runs/53273801907) passed both verify and pages, including the public artifact check. The push workflow ran the quick release checks. Full regression ran locally. The acceptance and tracking cleanup commits change documentation only.

Independent HTTPS checks returned HTTP 200 and byte equality with the local production build for all eight files, including the worker. SHA-256 evidence follows.

| File | SHA-256 |
| --- | --- |
| `index.html` | `0d312bbc9f3b0f03df7e2b48e68c56fdcd0fbc6c490a2749ef7d4159e19f348d` |
| `icon-512.png` | `2ec0cbf089675a379c2f574f74ea6085481952468b881f203547eddb9983e5f2` |
| `manifest.webmanifest` | `42f5474296745730a77651594b1056825260a4e913ae2ed4b62b2757a3f90665` |
| `icon.svg` | `b204826e0b0dc80ea5859e41d77504d6dd54cd58e5791b99188c9d00347045b0` |
| `icon-192.png` | `4ea07994168085c2d83e37d1b58ce2b77d2bea5e4c8e979951fe0bceb5a85437` |
| `sw.js` | `bdc9a2660a5019d7e7541ac697ccd5b584ea48ae7d186b2a3bb35eb00665008e` |
| `assets/index-BOPPKq1Y.css` | `5de2d6aa5820aded531daf60ff4564eacd55dfff2a6cb41e3f90de43a4b1add9` |
| `assets/index-DInd85VT.js` | `d32f9a1561e441aae7a2f3f735cda9b851a3877dfcb341156fd34964ef1f318e` |

Fresh Chromium and WebKit profiles confirmed both version indicators and control by /LifeCost/sw.js. With the network cut, all four routes reloaded through the worker, the Contract example rendered, Utilities suggested Recurring Bill, and an edit survived reload. WebKit used a disposable profile with a certificate exception for the environment proxy. The independent HTTPS comparison used certificate verification.

A separate Chromium profile loaded Pages 038 before deployment, saved a rent fixture under Telecom, then activated 044 through Settings. The offline page showed Contract, CNY 101.01 and the unchanged CNY 50.09 deposit. After editing offline and reloading, the saved type was contract and the category remained telecom.

## Limits

Older apps reject v5. Retain a previous backup for downgrades. Each former rent adds four bytes. A 2 MiB v4 fixture with 500 leases remained readable on repeated loads. The larger v5 write was rejected without truncation. At that boundary a save or JSON export requires reducing the snapshot size. No schema field is dropped to force a fit.

Desktop browser emulation does not certify a physical keyboard, screen reader, storage eviction or standalone installation. [P0.9](TODO.md) remains open for iPhone and Android hardware. No P1 feature was added.
