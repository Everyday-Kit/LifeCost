# P1 acceptance · 270102-045

2027-01-02 · [Approved plan](https://github.com/Everyday-Kit/LifeCost/blob/f7d40e294bc9c5ae859ae282300d7b04ec64cd7a/P1-TODO.md) · [Application](https://everyday-kit.github.io/LifeCost/)

## Product and engineering decisions

| Phase | Commit | Result |
| --- | --- | --- |
| P1.0 | 719e614 | Shared picker uses muted disabled digits, no strike-through. Selectable adjacent dates remain stronger. Forced colors retain a distinct outline. Added history validation and measured capacity. |
| P1.1 | 16eb86b | A stable parent and ordinal identify one paid or skipped decision. Preserve the original planned price, due date and terms. Correct or undo explicitly. Revisions use the same schedule generator. |
| P1.2 | f1a8661 | Item movements have independent codes, civil dates and audit timestamps. Direction follows kind. Disposal freezes inclusive days. Later recovery may change net, including a negative result. |
| P1.4 | 4d4307f | Settlement, dated manual evidence, historical references and current estimates have separate paths. One explicit preferences request can acquire one public day. |
| P1.3 | 4b269d6 | Simulations and comparisons stay in the dialog. Compute the target ceiling on exact projected net. Suppress combined projections with missing coverage. |
| P1.5 | 02ea684 | Month and list views share civil calendar rules. ICS emits explicit all-day events with stable UIDs and exclusive end dates, with optional alarms and amounts. |
| P1.6 | 3f60a60 | Insights separates recurring and item measures. Shared SVG includes tabular values. History CSV preserves IDs, dates, precise amounts and coverage. |
| P1.7 | Release below | Integration, transaction evidence pinning, bounded storage, migration, regression, documentation and delivery. |

The four routes and brand remain unchanged. No project dependencies, service accounts or background tasks were added. P2 and P3 remain outside this release.

- Recorded cash follows the payment date. Explicit zero is valid. Upcoming commitments follow corrected due dates in the next twelve calendar months and exclude paid/skipped instances. Late unconfirmed occurrences remain separate. Annual equivalents use applicable terms. No payment is inferred from time, renewal or expiration. Monthly averages divide recorded totals by calendar months touched, including partial months. Missing observations stay gaps in charts.
- A revision starts at an existing occurrence. Review the next dates before applying. Resolve conflicting later changes, overrides or settled occurrences first. Backfill applies to existing schedules only. No split payments. Archiving keeps history. Explicit deletion with history removes the linked records together.
- Group by original code before valuation. Use BigInt minor units and fractions through final rounding. Only compare monetary ranks with compatible units. A missing conversion blocks a full combined value. A matching actual settlement takes priority. Keep third-currency evidence visible. Never substitute current quotes for missing historical quotes.

## Storage and migration

The business database stays at IndexedDB v2. A validated snapshot and revision are written together after checking the captured revision. Abort, quota and stale revision failures keep the previous committed pair. No bulk rewrite at startup. Keep the 2 MiB core, 2,500 combined parents and 200 categories. The extension permits 10,000 history rows within 6 MiB total UTF-8 JSON. Actual byte size can bind first. A history page mounts 20 rows. The measured workloads support retaining the existing whole-snapshot transaction without a second indexed store.

| Synthetic years | Rows | JSON bytes | Encode and validate ms | Decode ms |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 865 | 287,953 | 42 | 35 |
| 5 | 4,325 | 1,322,711 | 248 | 106 |
| 10 | 8,650 | 2,619,346 | 193 | 188 |

Single local Node sample from tests/history.test.mjs. One daily plan modeled at 365 rows per year, 40 monthly plans and 20 items with yearly maintenance. Each restored snapshot matched its input. Timings include warm-up variation. A second offline test used 3,653 recorded payments in 1,103,322 bytes. Reload/detail/archive wall times were 173/117/219 ms on Chromium and 209/155/213 ms on WebKit. The count survived the write. Whole-snapshot validation still scales with data size and can pause a slower device.

Read v1–v5 through the compatibility boundary. Preserve category deletions, stable IDs, corrections, manual markers, scaleVersion 1, deposits and original monetary strings. Legacy rent maps to contract. Never infer a new classification or consent. A non-null recovery becomes one deterministic entry, including zero. Ignore the mirror in sums. An anomalous recovery without disposal uses acquisition as a provisional date. No synthetic payments. V5 remains available for core-only snapshots. V6 carries history and purchase evidence. Merge compares migrated parents with children and rejects divergent identities. Explicit replacement is separately confirmed.

Older clients reject v6. Keep a previous backup before downgrading. A legacy file near 2 MiB may remain readable yet exceed the write/export limit after normalization, for example the four extra bytes per former rent. Keep the source and shorten optional text before retrying. Never reset the database. See [schema](docs/data-schema.md) and [business definitions](docs/domain-rules.md).

## Reference service and privacy

See [FX audit and provider terms](docs/fx.md). A credential-free browser request from the Pages origin for 2024-02-25 returned HTTP 200 and 199 rows. Weekend observations varied by leg. VED was absent across the samples. Support for a currency on one date proves nothing about another date. The request exposes the manually selected day, IP and Origin. No record data is sent. Default off, no automatic historical lookups, no redirects, no per-record requests. The latest batch and historical cache are separate from business storage and the worker.

Keep 30 distinct requested days. Reject later observations and preserve old data on failure. A pin copies just the required blended evidence into the transaction. Pin, dated manual rate or settlement can travel in JSON. Other cached batches are disposable and excluded from export. Eviction or restore can remove coverage for unpinned estimates. Re-fetching a missing day can change the reference shown. No external service is needed to enter, correct or restore business records.

## Validation and performance

- Clean install, full lockfile audit (zero reported vulnerabilities), TypeScript, build and release inventory passed. Both Asia/Shanghai and America/New_York passed all 41 Node checks including migration, civil date, exact crypto, rollback boundaries, schedule and architecture checks. CSS audit found zero literal violations and zero repeated selector/property pairs. The one existing hidden-state override remains.
- npm run full passed 39 cases per engine in Chromium 158 and WebKit 26.5. Additional history_cache, history_scale and history_matrix passed in both. Coverage includes conflict and storage failures, offline editing, confirmation, correction, skip, undo, price revisions, CSV, v6 duplicate handling, replacement, reload, calendar, simulation isolation, history cache retention, cancellation and cross-client deduplication. The UI matrix covered English and Simplified Chinese, light and dark, 320/360/390/430/768/1280 px and Chromium forced colors.
- A separate worker transition used a rebuilt 270102-044 fixture in both engines, a rejected corrupt candidate and a dirty second tab. Verified successful transition, offline navigation and preserved records. Local tests used disposable origins.
- Independent Python icalendar and JavaScript ical.js parsers read, serialized and re-read a leap-day fixture with long Chinese text, punctuation, an embedded newline and a one-day alarm. Both retained two events and the exclusive March 1 end. These tools were used outside the project. Export spans at most 367 inclusive days and 2,000 events. An ICS file contains private details. Re-import behavior varies by client. Closed-app reminders, native calendar imports and OS alarms are unverified.
- P0.9 remains open for physical iPhone Safari and Android installation, home-screen storage, touch/keyboard and assistive input, backup, offline launch and upgrade. Desktop browser emulation cannot certify those behaviors.

| Build metric | 270102-044 | 270102-045 |
| --- | ---: | ---: |
| Entry JS gzip bytes | 47,244 | 59,894 |
| All JS gzip bytes | 47,244 | 66,026 |
| CSS gzip bytes | 4,889 | 5,044 |
| Precache files excluding worker | 7 | 11 |
| Inventory raw bytes | 162,682 | 210,669 |
| Inventory gzip bytes | 76,920 | 95,851 |
| Chromium cold / handler / next frame ms | 61.5 / 26.6 / 34 | 60.3 / 21.3 / 27.6 |
| WebKit cold / handler / next frame ms | 240 / 27 / 196 | 220 / 19 / 171 |

Local five-run medians at 390 × 844 using tests/audit.py. Cold measures the initial Add action becoming available. Interaction measures synchronous work and event to next frame. Variation across runs precludes a speedup claim. Calendar, simulator, analysis and chart modules load on demand and are precached. All chunks together remain within the existing 150 KiB gzip guard. No performance threshold changed.

## Release evidence

[Release commit f508338](https://github.com/Everyday-Kit/LifeCost/commit/f508338a88e4edd8b532a998f64170864fb2abd8) · [GitHub Actions 53291881499](https://github.com/Everyday-Kit/LifeCost/actions/runs/53291881499) · [Verify](https://github.com/Everyday-Kit/LifeCost/actions/runs/53291881499/job/165037962077) · [Pages](https://github.com/Everyday-Kit/LifeCost/actions/runs/53291881499/job/165038102940)

Both jobs succeeded. Push used the quick Chromium gate. The complete dual-engine regression ran locally. Pages compared each artifact digest with its public URL. Independent checks on 2027-01-02 also matched every one of the twelve deployed files byte for byte. The isolated live browser and local HTTP client used a certificate exception for the execution proxy. GitHub's HTTPS comparison used normal certificate validation. No application TLS settings changed.

Fresh Chromium loaded the public root with HTTP 200 and version 270102-045. Settings reached Offline Ready. The active scope was https://everyday-kit.github.io/LifeCost/ with the single matching version cache. After disabling networking, reload restored the same version and the Add action. A separate offline browser fixture retained a USD 1.23 settlement on a CNY 8.20 payment after CSV and JSON export, replacement and reload in both engines.

| Resource | Bytes | SHA-256 |
| --- | ---: | --- |
| assets/analysis-C2mwx0CN.js | 3326 | 14f5fdf72aaae346aa7e6a8c7b94fbcb8652e19dd201f741f7fb29173345020e |
| assets/calendar-htQLQnk2.js | 4050 | 73f905f643cea0b7b9119aac7c41e5fb7257b9f0c4942ed3b181630353db8236 |
| assets/chart-DrMXbQyR.js | 1289 | 4926af6634a0901e2e2cad684f0f67aba1c5b8405b7f0a55f2304a07c43fd483 |
| assets/index-BTeAI1ez.css | 18033 | cb7238837ce653728234b4ca11e460e5aab3cd257282e546998bd22508eca85e |
| assets/index-Bsb-ffQr.js | 154222 | 994d58a939c0a97f278a8c060bc3ae404151848a710630dde6e40e260d340600 |
| assets/simulator-Bcffvdo4.js | 2872 | 476066b661df24ceee354e7af24d43ff09bf8c8d41e0254f1c68b9482ba14717 |
| icon-192.png | 6605 | 4ea07994168085c2d83e37d1b58ce2b77d2bea5e4c8e979951fe0bceb5a85437 |
| icon-512.png | 18538 | 2ec0cbf089675a379c2f574f74ea6085481952468b881f203547eddb9983e5f2 |
| icon.svg | 444 | b204826e0b0dc80ea5859e41d77504d6dd54cd58e5791b99188c9d00347045b0 |
| index.html | 916 | f7dcf6b045a59b0914c45ef003c6da30e59622cfc936da9b234c6c42679eabb2 |
| manifest.webmanifest | 374 | 4a5234a46a712b933061714cb3c9c1683f045cfd2ab3e456432abce9fbc2a834 |
| sw.js | 3274 | a64c213e5f6c5539df7c337f6e849f34e4f157dbdd7719c3b76451be5cf85455 |
