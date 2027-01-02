# LifeCost P2 acceptance · 270102-053

2027-01-02 · [Approved plan](https://github.com/Everyday-Kit/LifeCost/blob/3982235f75220cbf146932a324309dd90790dc9d/P2-TODO.md) · [Application](https://everyday-kit.github.io/LifeCost/) · [Data contract](docs/data-schema.md)

## Scope and decisions

| Stage | GitHub commit | Result |
| --- | --- | --- |
| P2.0 | e8f8b85 | Audited all four routes and shared controls. Kept IndexedDB v2 and measured a separate usage-row allowance within existing byte ceilings. |
| P2.1 | 50dde80 | Explicit free interval before ordinal zero. Price-only Change preserves calendar origin, day restoration, offsets and locked decisions. The ordinary entry path stays visible. |
| P2.2 | 954642c | Multiple independent plans per item. Civil expiry, countdown, elapsed percentage with known start, Overview, Calendar and stable all-day ICS. No automatic costs. |
| P2.3 | 2829934 | Count and day observations remain independent. Actual use requires an entry. Signed original costs use exact fractions. |
| P2.4 | 8f90f7a | Template allowlist, management, explicit replacement and pinned type. Category deletion includes template references. |
| P2.5 | 69a6305 | Selection restricted to checked loaded records. One revision-checked operation for archive, restore, category or confirmed deletion. |
| P2.6 | 77d1327 | Current and regular monthly estimates, original-currency differences, usage populations, upcoming warranties, CSV fields and Gallery examples. |
| P2.7 | f139dd6 | Validation, accessible names, repeated manual type pinning, optional saved alarms and duration suggestions, release evidence and permanent guidance. |

Keep Overview, Recurring, Items and Insights. No visual reskin, runtime dependency, new provider, media or ZIP support. No P3 implementation. A seven-day trial starting January 2 has its first charge January 9. Introductory and regular amounts belong to successive intervals. A cycle counts real occurrences. Day counts or dates between charges are refused. A single-date correction does not reset the nominal sequence. Trial or promotional expiry alone creates no payment. No closed-app alarm guarantee.

Keep each warranty distinct even on a shared expiry day. Suggestions of one, two, three or five years use the day before the clamped anniversary and require review. Disposed or archived items retain all plans without reminders. Additional paid fees belong in the cost ledger. Missing use, explicit zero, disabled tracking and a positive total have distinct meanings. Cost per recorded use uses the grouped signed net over positive recorded uses. The utilization denominator is inclusive holding days and freezes at disposal. No combined metric appears with partial FX. Missing dates never imply complete non-use. See [business rules](docs/domain-rules.md).

## Capacity, migration and recovery

Portable v7 adds optional fields only. Read v1–6 through their version boundaries, preserving category deletions, original precision, correction ordinals, actuals, recovery, evidence and preferences. No inferred coverage or usage. Reads do not rewrite stored bytes. The next successful save emits the minimum required v5/v6/v7 envelope. A parent and all its children merge as one. Divergent IDs require review. Replace requires confirmation. Restore cannot enable networking. Keep a pre-upgrade file for older clients. CSV is read-only interchange. JSON alone restores the snapshot.

The unchanged 2 MiB core covers 2,500 combined parents, 200 categories, up to 200 presets and 20 warranties per item. Financial history stays capped at 10,000 rows. A ten-year daily workload for 20 items would exhaust that pool several times. Compact parent-local tuples have a separate 80,000-row ceiling. Actual UTF-8 bytes can bind before counts. All data still shares 6 MiB. Warning begins at 90% of a byte or history threshold. No truncation. Keep off-device backups. Quota, abort and stale revision leave the saved revision and histories untouched. One readwrite transaction remains feasible at the measured sizes. Whole-snapshot work can pause slower devices.

| Years | Financial rows | Usage rows | P1 bytes | Combined bytes | Combined encode / decode ms |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 865 | 7,300 | 287,953 | 496,315 | 60 / 102 |
| 5 | 4,325 | 36,500 | 1,322,711 | 2,319,473 | 184 / 190 |
| 10 | 8,650 | 73,000 | 2,619,346 | 4,601,608 | 210 / 426 |

Single Asia/Shanghai Node 24 run of tests/history.test.mjs and tests/refinements.test.mjs. One 365-row-per-year plan, 40 monthly plans, 20 items with yearly servicing. Combined adds 40 warranties, 20 presets and daily usage. Each restored object equals the input. Validation is included. Timing depends on JIT warm-up, machine and concurrent work.

## Verification

- Clean npm install from unchanged lockfile, audit including development packages at low severity (zero reported), strict TypeScript, build and release inventory. Two independent local build trees produced identical bytes. All 50 Node tests passed separately under Asia/Shanghai and America/New_York. Includes migration, v7 schema rejection, precision, calendar correction, archive and ownership. CSS audit found 183 rules, 579 declarations, zero literal violations or repeated selector/property pairs, one existing hidden-state override.
- The full suite passed 41 cases per engine in Chromium 158 and WebKit 26.5 against the same build in an isolated workspace. Coverage includes 320, 360, 390, 430, 768 and 1280 px, English and Simplified Chinese, both themes, increased contrast, Chromium forced colors, touch, keyboard, focus, nested dialogs, charts, read-only calendars, v7 export and replacement, trials, usage, warranties, selection and rollback.
- The first browser run found two buttons inside a closed pricing disclosure without readable names in the audit. Explicit localized labels fixed both. WebKit also navigated during the two-tab upgrade test when the shared update action changed state. The fixture now settles the previous registration and asserts no waiting worker before serving the candidate. Checks for a real waiting worker, corrupt-install rejection, dirty drafts, unrelated caches and offline reload remain in place.
- Separate preset_review, history_cache, history_scale and history_matrix passed in both engines. Rebuilt 270102-045 matched the previous public inventory. Both engines upgraded that release with a dirty second tab, retained data and reloaded all routes offline. Failing requests used disposable local origins.
- icalendar and ical.js, installed only in a separate test workspace, each parsed, serialized and re-read six events with six unique UIDs, four optional alarms, long Unicode names, escaping, a newline and exclusive next-day ends. ICS remains limited to 367 inclusive days and 2,000 events. Files contain private data. Client behavior varies.

| Measure | 270102-045 | 270102-053 |
| --- | ---: | ---: |
| Entry JS gzip bytes | 59,894 | 71,071 |
| All JS gzip bytes | 66,026 | 77,948 |
| CSS gzip bytes | 5,044 | 5,044 |
| Precache files excluding worker | 11 | 11 |
| Precache raw bytes excluding worker | 210,669 | 245,508 |
| Precache gzip bytes excluding worker | 95,851 | 107,775 |
| Chromium cold / handler / next frame ms | 90.6 / 36.7 / 43.2 | 58.5 / 25.5 / 32.8 |
| WebKit cold / handler / next frame ms | 328 / 22 / 265 | 271 / 24 / 200 |
| Chromium 3,653 payments, reload / detail / archive ms | 228 / 135 / 261 | 140 / 107 / 199 |
| WebKit 3,653 payments, reload / detail / archive ms | 271 / 175 / 469 | 250 / 189 / 352 |

Five clean 390 × 844 contexts per engine in tests/audit.py. Cold is time to available Add action. Interaction is synchronous handler and next animation frame opportunity. Timing variance precludes a speedup claim. The all-chunk guard remains 150 KiB gzip. No CSS or dependency growth. The P1 payment sample uses 1,103,322 bytes. The separate P2 scale test contains 73,060 observations and 42 items in 1,989,053 bytes. Reload, detail and 42-item archive took 204 / 99 / 334 ms on Chromium and 323 / 158 / 390 ms on WebKit. History mounts 20 rows initially. Confirmed all 73,060 rows survived archive and restore. Rejected quota failure, forced abort and stale revision before the successful batch.

## Release evidence

[Release commit f139dd6](https://github.com/Everyday-Kit/LifeCost/commit/f139dd6b1577958b121c5da786d13d233165c163) · [Actions run 53306201017](https://github.com/Everyday-Kit/LifeCost/actions/runs/53306201017) · [Build and smoke tests](https://github.com/Everyday-Kit/LifeCost/actions/runs/53306201017/job/165082904652) · [Pages deployment](https://github.com/Everyday-Kit/LifeCost/actions/runs/53306201017/job/165083151954)

- Both jobs succeeded. Pages reported 12 verified files at 13:50 UTC on 2027-01-02. The runner warned about the Node 20 target of existing actions running on Node 24. Review those action versions separately.
- Independently requested every public file with the release SHA as a cache key. All 12 responses returned HTTP 200 and matched the build byte for byte. These requests validated TLS with the environment trust bundle. The separate disposable Chromium profile needed a certificate exception for the test proxy. No application TLS settings changed.
- The unparameterized [public root](https://everyday-kit.github.io/LifeCost/) returned HTTP 200 with version 270102-053. Settings reached Offline Ready. Service worker scope matched the application URL with one versioned cache. With networking disabled, Overview, Items, Insights and Recurring reloaded. A newly saved trial persisted after offline reload without page errors. The profile contained only test data.
- The acceptance archive changes Markdown only. It leaves the verified application version and artifacts in place.

| Public file | Bytes | SHA-256 |
| --- | ---: | --- |
| assets/analysis-B2UWSwef.js | 4476 | 2d0231c4a5b3ab8141c8e6ddc353215287e95ed113bdb0beff8134d197c9f8e9 |
| assets/calendar-D0lzJ-Lm.js | 4802 | e5e7e5fbaa438bc48e87dee43248934fbcf7fb7e0a5250db61c12cbe1b72564e |
| assets/chart-BDzhNE5Z.js | 1289 | 330b7108be75f82a228e24150eb0e6643bd8e424bf176917e8d90208c38158b7 |
| assets/index-BJyQNF12.js | 187159 | b26f3713806af0cb88b0852b5aaf615f2d3e701bd5af0b14b87f24d2c487556a |
| assets/index-BTeAI1ez.css | 18033 | cb7238837ce653728234b4ca11e460e5aab3cd257282e546998bd22508eca85e |
| assets/simulator-1lvqpWtW.js | 2872 | 98ece7abfdbd3a35ebc1bae7e18c1610038e0c4f8198e8cec3ed7e041ad7bb9e |
| icon-192.png | 6605 | 4ea07994168085c2d83e37d1b58ce2b77d2bea5e4c8e979951fe0bceb5a85437 |
| icon-512.png | 18538 | 2ec0cbf089675a379c2f574f74ea6085481952468b881f203547eddb9983e5f2 |
| icon.svg | 444 | b204826e0b0dc80ea5859e41d77504d6dd54cd58e5791b99188c9d00347045b0 |
| index.html | 916 | f2cd64877f02efea8702719206edc665c92ca298fa3c3eb490599d38a8411c6a |
| manifest.webmanifest | 374 | 5124a54b91ced682cdf21c918f9004f6f51a07a0e59ca1f6ef574608dfe8a19e |
| sw.js | 3274 | 6babf4dd34d8d605368c129814963d1b69c47713f29ed4b7adffff051ee4ce5c |

## Remaining acceptance

P0.9 remains open. Verify installation, offline launch, upgrades, storage eviction, screen readers, native keyboards, calendar imports and reminders on physical iPhone and Android. Desktop engines cannot certify those behaviors. Review the product and stabilize before evaluating P3 separately. Photos, attachments and ZIP backups are excluded.
