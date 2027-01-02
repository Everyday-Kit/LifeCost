# LifeCost P0 UI Follow-up · 270102-038

2027-01-02 · [Baseline 270102-031](https://github.com/Everyday-Kit/LifeCost/commit/26054fe36c2347a8cf96125bb80e4d620b63cad7) · [Pages](https://everyday-kit.github.io/LifeCost/) · [Release commit](https://github.com/Everyday-Kit/LifeCost/commit/b0452d3cc96f4f9c06273e782b44ff540733ffae) · [Actions](https://github.com/Everyday-Kit/LifeCost/actions/runs/53267955057)

## Changes and decisions

| Stage | Result |
| --- | --- |
| U0 | Removed the field from public/icon.svg. Kept the navy paths, 64-unit viewBox and 32px header geometry. The dark shell outlines only the strokes. Favicon and manifest share the vector. The build renders and byte-checks both PNGs and tests transparent negative space. The Apple touch link uses the 192px output. |
| U1 | Pure Select centers 3–4 letter codes before the 28px divider region. The popup matches the 88px trigger. Equal insets and an independently positioned check keep selected and ordinary text centered. Only short code lists suppress the visible scrollbar. Touch, wheel, arrows and type-ahead remain available. |
| U2 | The native 40px language action renders EN in Chinese and 中 in English. It shares preferences with Settings and retains focus and a translated accessible name. No selected state. |
| U3 | Removed provider, observation and fetch details from amounts, totals and previews. Original money, ≈ estimates, partial coverage, missing legs and stale severity remain. No changes to money, calculation, provider or FX cache code. |
| U4 | The footer and Preferences share the same exchange instance. Public dates span all retained nonidentity quotes. Individual observations, manual overrides and receipt time are in Preferences. A one-shot refresh can run with automatic access off and before 24 hours. It still honors the 60-second reservation across tabs. Dashboard amounts refresh independently of pagination and disclosures. |
| U5 | 28 unique defaults yield 17 item and 15 recurring choices. Health, transport, pets and Other share IDs. Custom names remain literal. Historical assignments remain accessible. Legacy snapshots preserve broad Home and Digital slots or their absence. New installs use Housing and Digital Subscriptions in their place. |
| U6 | Updated both READMEs, AGENTS, [controls](docs/component-catalog.md), [design](docs/design-system.md), [CSS](docs/css-architecture.md), [FX](docs/fx.md), [schema](docs/data-schema.md) and testing guidance. No dependency, budget, business date or roadmap changes. |

## Data and failure handling

JSON v4 marks a complete category list, including user deletions. Readers validate v1–v3 before adding eligible defaults in memory. No automatic write on read. Migration respects existing IDs across collections, normalized English and Chinese names, 200 categories and 2 MiB. Merge compares explicit incoming data. Replacement uses the upgraded snapshot. The IndexedDB version stays at 2 and writes still check revisions. Older builds reject v4. Retain an earlier export if downgrading.

- Exercised renamed and missing defaults, names differing by case, spaces and width, collisions with archived records, near-limit inputs, scope, immutable fallback, cancellation and atomic reassignment. Tested a legacy replacement, default deletion, repeated offline loads, export, legacy merge preview and v4 restoration with the origin returning 503.
- Installed the saved 031 production build on an isolated origin. Created CNY 1,234.56, activated 038, disabled the origin and checked the stored snapshot before editing. Both engines preserved the previous category prefix and 123456 minor units after an offline edit and reload. Also covered invalid imports, unknown versions, aborts, storage denial, stale tabs and damaged cache installs.
- Intercepted only the anonymous provider request in disposable tests. Checked success, mixed and equal observation dates, unchanged original records, pending drafts, cross-tab reservation, repeated clicks, throttling, HTTP failure, timeout, offline and retry. A successful fetch does not advance a quote date by itself.

## Verification

Node 24.24.0, clean npm ci, zero audit findings at low threshold, strict TypeScript and 27 tests passed under both America/New_York and Asia/Shanghai. Production build, inventory verification and Chromium smoke passed.

Chromium 158.0.8127.0 and WebKit 26.5 each passed all 30 full suites plus the production shell matrix, which was then included in the full runner. The shared Gallery and offline application each covered 320, 360, 390, 430, 768 and 1280px in English and Simplified Chinese, light and dark. Assertions measure text bounds and panel edges, selected check clearance, unchanged toolbar placement, keyboard and touch behavior. Inspected 320px screenshots in both themes.

CSS source audit with scripts/ui-audit.mjs on both revisions

| Measure | 031 | 038 |
| --- | ---: | ---: |
| Rules / declarations | 168 / 541 | 176 / 560 |
| Repeated selectors / declaration pairs | 58 / 162 | 58 / 173 |
| Repeated selector-property combinations | 0 | 0 |
| Design literals outside registry / unused tokens | 0 / 0 | 0 / 0 |
| Important declarations for hidden elements | 1 | 1 |
| Referenced tokens / defined tokens | 290 / 89 | 306 / 90 |

Shared layout and state rules account for repeated declaration pairs. No added feature skin. Reviewed text selection, theme tokens, local SVG paths, checked language keys, page-lifetime footer listeners and route and modal abort signals.

## Performance

| Bytes | 031 | 038 | Change |
| --- | ---: | ---: | ---: |
| Entry JavaScript gzip | 43,771 | 46,271 | +2,500 |
| CSS gzip | 4,691 | 4,889 | +198 |
| Seven cached files raw | 155,526 | 160,475 | +4,949 |
| Seven cached files gzip | 74,843 | 75,947 | +1,104 |

The 150 KiB JS ceiling is unchanged. Category labels and inline SVG paths are in the entry bundle. A 2,500-record fixture occupied 1,342,081 bytes. Both engines mounted 40 initial cards, computed CNY 62,500.00 and found the last record by search.

Seven alternating cold contexts per build on the same loopback origin at 390 × 844, with the full suite stopped. Values are median milliseconds. Usable ends when the Add action mounts. Dialog sync measures the click handler and next frame includes the wait for the next animation frame.

| Engine | Usable 031 → 038 | Dialog sync 031 → 038 | Next frame 031 → 038 |
| --- | ---: | ---: | ---: |
| Chromium 158 | 56.7 → 74.9 | 21.7 → 20.8 | 29.0 → 27.0 |
| WebKit 26.5 | 223 → 230 | 18 → 34 | 198 → 241 |

The observed cold median increased in both engines. The WebKit frame time also rose in the standalone run. Timing varied considerably with host load. In an earlier run during regression, WebKit next-frame medians were 197 → 169 ms. These small desktop samples cannot establish device latency or a consistent change in frame cost. No external startup requests in the production performance checks.

## Release and limits

Actions run [53267955057](https://github.com/Everyday-Kit/LifeCost/actions/runs/53267955057) completed successfully. The [verify job](https://github.com/Everyday-Kit/LifeCost/actions/runs/53267955057/job/164961667732) passed the push gate including Chromium smoke. The optional full workflow step was skipped on push. Full two-engine regression ran locally. The [Pages job](https://github.com/Everyday-Kit/LifeCost/actions/runs/53267955057/job/164961845182) deployed and verified the artifact.

- Independently fetched all eight deployed files over certificate-verified HTTPS. All returned 200 and matched local bytes. The browser version button, HTML and manifest reported 270102-038. Both browsers were controlled by /LifeCost/sw.js.
- A Chromium profile on the live 031 site created a test record before deployment. It upgraded through Settings, then reloaded offline from the new worker and retained CNY 101.01.
- Fresh Chromium and WebKit sessions verified toolbar geometry and both language actions. A live one-shot Chromium request succeeded with the observed range 2026-12-31 – 2027-01-02. Both engines then loaded all four routes from the worker with connectivity blocked and retained an offline edit across reload. The disposable WebKit context allowed the workspace proxy certificate exception. Independent byte verification used normal certificate validation with the workspace CA.

| Deployed file | Bytes | SHA-256 |
| --- | ---: | --- |
| assets/index-BOPPKq1Y.css | 17364 | `5de2d6aa5820aded531daf60ff4564eacd55dfff2a6cb41e3f90de43a4b1add9` |
| assets/index-CDx8tWd4.js | 116234 | `48a62e7915c75cba99cf7a8c0e7486fa5b88f974cb825ae8fc8bb5799c85fb96` |
| icon-192.png | 6605 | `4ea07994168085c2d83e37d1b58ce2b77d2bea5e4c8e979951fe0bceb5a85437` |
| icon-512.png | 18538 | `2ec0cbf089675a379c2f574f74ea6085481952468b881f203547eddb9983e5f2` |
| icon.svg | 444 | `b204826e0b0dc80ea5859e41d77504d6dd54cd58e5791b99188c9d00347045b0` |
| index.html | 916 | `fe9b402c03bc729d8d5778c5216164679d80e09a9fd8ef03edd435bbfb836dde` |
| manifest.webmanifest | 374 | `b3db8bbbb369d3eb60d73c171c39c221164e05fa3db76227fe1250ac2a3b9988` |
| sw.js | 2888 | `b38337fbd3d3278ec5bca20d493b421c8264c59811d2088607b01e4cb6394343` |

Transparency is verified in the source, generated pixels and browser header. Installed artwork can be composited or masked by the OS. Physical iOS and Android installation, standalone storage and accessibility remain in [P0.9](TODO.md). Automated desktop emulation cannot certify these behaviors.
