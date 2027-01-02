# LifeCost P0 acceptance · 270102-031

2027-01-02 · [Application](https://everyday-kit.github.io/LifeCost/) · [Baseline](https://github.com/Everyday-Kit/LifeCost/commit/4895b0183dc9ac519e5bb4d754d9b35a47cb652f) · [Rules](docs/domain-rules.md) · [Storage](docs/data-schema.md) · [FX](docs/fx.md)

## Delivered scope

| Stage | Behavior and evidence |
| --- | --- |
| Shared prerequisites | One read-only calendar trigger with keyboard access, field-specific bounds, optional clearing, cancel and focus return. Linked monetary fields share currency confirmation. Two Settings sections and P0.FX reused. KRW and KWD entered, disabled, edited offline and restored. |
| P0.3 | Stable category IDs and icons, reassignment across both collections after confirmation, local date presentation. DB v1 pilot upgrade, transaction abort, stale revision and future DB refusal. |
| P0.5 | Recurring CRUD, filters, subscription, rent, other, trial, fixed term, all intervals and independent dates. Manual outstanding markers and three ordinal correction scopes. Calendar quarter Jan 31 moved one day earlier gives Apr 30 for a single override and Apr 29 with a fixed −1 day. Re-anchoring to Jan 29 resets the offset. Deposit excluded. |
| P0.6 | Item CRUD, search, original-code sorting and disposal. CNY 7,999 purchase and CNY 8,000 recovery on day one yields CNY −1.00 daily. Archiving leaves disposal unchanged. Reopening a saved first-use date covered. |
| P0.7 | Separate renewable, upcoming, overdue, expiry, net and daily item views. Date drill-down and category breakdown. Weekly charge of CNY 31 with the first bill moved to Jan 2 contributes CNY 155 to Jan 1–30. No double-counted expiry. |
| P0.8 | Lossless JSON, explicit conflict values and merge limits, confirmed replacement, CSV formula-prefix protection and exact decimal text, opt-in examples and confirmed clear. Import never enables networking. |
| P0.9 | Install guidance and explicit best-effort persistence request. Both desktop engines passed the upgrade and offline tests below. Physical devices remain open. |
| P0.10 | Bilingual usage, permanent contracts, release audit and publication. P1–P3 remain in TODO. |

## Data boundaries and upgrade checks

- Business records remain in the same bounded, revision-checked IndexedDB store. V1 backups keep their historical fiat whitelist. V2 preserves scaleVersion 1, FX settings and correction data. Only a snapshot containing an explicit manual outstanding marker needs v3. The ordinal identifies the tracked bill. It cannot establish settlement. Old readers reject that extension. Retain a pre-upgrade backup if a downgrade is needed.
- Manual markers follow corrected dates. Domain round trips exercised each correction scope, ordering conflicts, leap years, anchor restoration, independent service dates and resetting a correction. The UI exercised actual calendar clicks, keyboard rejection, a malformed date injected by the test, explicit scope changes, offline saves and reloads. A local date rollback preserves existing affected items without admitting future-dated imports or computing misleading totals.
- Upgraded a production build of 270102-023 to this candidate in disposable Chromium and WebKit profiles. Compared the complete prior data snapshot after activating, disconnected the origin, edited and reloaded with the original 123456 minor units intact. A separate corrupted icon fixture rejected an upgrade and retained the prior working cache. A good update preserved an unsaved sibling draft, unrelated cache, examples and an occurrence correction through offline reloads of all four routes.
- No added dependency, rate provider, consent default, payment ledger, historical FX, charts, simulator, sync or background service. Forecast amounts remain separate from recorded spending. Price rankings compare original currency groups only.

A second offline scenario in both engines exported a v3 snapshot with a single override, fixed offset, future revision, manual marker, USD item and directed manual quote. After confirmed clear, replacement and reload, the full data matched. Effective January dates were the 4th, 13th and 31st. USD 7,999 remained visible alongside its CNY 55,993 estimate at 7.

## Regression and performance

Full release regression passed all 28 suites on each engine (56 runs). The previous FX test had matched two disclosures. The test now waits for Original specifically. An interrupted HTTP fixture produced a closed socket message in the upgrade test. The cache, activation and data assertions passed.

Node 24.24.0, locked npm install, full dependency audit at low threshold (zero reported), strict TypeScript, 25 tests passed under both Asia/Shanghai and America/New_York, production build and release verification. The independent rebuild matched all bytes. The CSS audit counted 168 rules, 541 declarations, zero stray literals, zero repeated selector/property entries and the single permitted hidden override. Pinned design tokens and performance limits unchanged.

| Build measure (bytes) | 270102-023 | 270102-031 |
| --- | ---: | ---: |
| Initial JavaScript gzip | 29,046 | 43,771 |
| CSS gzip | 4,657 | 4,691 |
| Seven precached files raw | 115,811 | 155,526 |
| Seven precached files gzip | 60,080 | 74,843 |

The 153,600-byte initial JS limit is unchanged. Service worker is the eighth deployed file. No secondary route needs a network module after installation. Five clean local contexts per engine, width 390, median milliseconds. A frame is a paint opportunity. Mobile results can differ from these local samples.

| Engine | Navigation to Add | Open handler | Open to next frame |
| --- | ---: | ---: | ---: |
| Chromium 158 | 48 | 20.7 | 26.3 |
| WebKit 26.5 | 177 | 19 | 174 |

At the 2,500-record limit, a synthetic 1,340,665-byte snapshot of monthly CNY 25 records produced CNY 62,500.00 with only 40 initial cards. Search found the last record. One local reload through assertions took 886 ms on Chromium and 1,143 ms on WebKit. These measurements include browser automation. Aggregation and validation still scale with snapshot size.

## Remaining checks

No physical iPhone or Android hardware was available. Desktop WebKit and touch automation cannot certify home-screen storage sharing, device keyboards, screen readers, actual eviction or platform installation. Keep a separate private JSON backup. First use and optional reference refresh require connectivity. Manual rates and original amounts remain usable offline.

## Publication evidence

[Release commit 34f1407](https://github.com/Everyday-Kit/LifeCost/commit/34f1407c446b15cdc1aec09f8d932c042e8d41cc) · [Actions 53263201948](https://github.com/Everyday-Kit/LifeCost/actions/runs/53263201948) · [Verify](https://github.com/Everyday-Kit/LifeCost/actions/runs/53263201948/job/164946686001) · [Pages](https://github.com/Everyday-Kit/LifeCost/actions/runs/53263201948/job/164946841200)

Both jobs completed successfully. The release tree matched the locally tested tree. CI compared deployed files to the Pages artifact. A second client independently verified all eight HTTPS responses byte for byte against the local build, including HTML, manifest, both PNGs, SVG, JS, CSS and worker. Public root HTTP 200, footer and version metadata 270102-031, worker at /LifeCost/sw.js.

In isolated live profiles, both engines reached Offline Ready. After cutting the test browsers' network connection, all four routes returned HTTP 200 from the worker. A fictional expense edit survived another offline reload. Chromium used the workspace CA in an ephemeral trust store. WebKit needed a per-test TLS exception for the workspace proxy. The independent byte comparison used certificate validation. No application trust, cache or network policy changed.

A separate Chromium profile installed the published 270102-023 **before** deployment and saved CNY 101.01. After the release, Settings applied 270102-031 on the same origin. The original name and amount remained after a network-disconnected reload served by the new worker.

The documentation closeout changes no production inputs. The earlier [control alignment follow-up](https://github.com/Everyday-Kit/LifeCost/blob/4895b0183dc9ac519e5bb4d754d9b35a47cb652f/PROGRESS-CONTROL-ALIGNMENT.md) was already closed by [UI acceptance](UI-REPORT.md). Its hardware caveats remain in the open checklist.
