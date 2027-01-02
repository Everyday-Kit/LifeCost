# LifeCost — Development TODO

Product: LifeCost / 生活成本
Repository: Everyday-Kit/LifeCost
Tagline: Know what you spend. See what it's worth.
中文：看清每一份支出，衡量每一份价值。

## Product boundaries

A lightweight, local-first tool for recurring expenses and lifetime ownership cost. Not a general ledger.
- Recurring: subscriptions, rent, parking, insurance, telecom, memberships and other predictable costs.
- Items: purchase, ownership duration, maintenance, recovery/resale and daily ownership cost.
- Overview: normalized run-rate, upcoming payments, service/contract expirations, and item costs.
- Insights: cost composition, forecast, recorded payments and ownership cost analysis.
- No account, backend, bank integration, investment tracking, variable daily expense ledger, advertising or telemetry in MVP.

## Engineering requirements

- TypeScript strict + Vite, static GitHub Pages via GitHub Actions, /LifeCost/ base path; lightweight modular UI, prefer native web APIs and SVG charts. Choose framework only if justified.
- Follow Everyday-Kit design: Nordic blue, restrained cards, clear numeric hierarchy, mobile-first, desktop adaptive, English/Simplified Chinese, system/light/dark themes. No external runtime fonts/CDN/logo APIs.
- IndexedDB for domain data, transactions and schema migrations; LocalStorage for small preferences. Pure domain functions independent of UI/storage; inject civil-date today and FX rates. Derive metrics, avoid duplicate persisted totals.
- Store currency and exact minor-unit amounts, honor currency-specific precision, use rational/decimal calculations, round only at display or explicit money boundaries. Never sum different currencies directly.
- Civil dates YYYY-MM-DD; no UTC-midnight/date-only timezone conversion mistakes. Audit timestamps separately; refresh derived dates on foreground and local midnight.
- PWA offline after successful initial cache; all core assets, locales and views available offline; startup first, cache secondary modules after. Explicit offline readiness, safe SW updates, LifeCost-only cache scope, never clear IndexedDB in SW upgrade. Storage persistence best effort; backups essential.
- Every app code release increments canonical version and synchronizes visible version, manifest/build and SW cache/precache references. Validate consistency in build. Docs-only commits need not bump app version.
- Accessible controls, keyboard/focus restore, labels, contrast, reduced motion, comfortable touch targets; custom dialogs, not native alert/confirm/prompt; lock background scrolling and avoid unwanted input autofocus on mobile.
- No overdesign/over-testing. Necessary domain tests, critical integration and browser smoke, deployment and offline upgrade verification.

## Domain rules

[Foundation calculation contract](docs/domain-rules.md) and [schema](docs/data-schema.md) define implemented behavior. The requirements below also describe future product scope.

### RecurringExpense (shared subscriptions and rent model)

Fields: stable id, name, type, categoryId, icon, currency, amountMinor, billing interval unit/count, anchor date/rule, optional first service date, billingDateOffsetDays, occurrenceOverrides (stable occurrence IDs and explicit due dates), effective-dated anchor revisions, auto/manual/non-renewal mode, status, service expiry, contract start/end, refundable deposit, management URL, notes, reminder lead days, audit timestamps.

Supported billing presets in P0:
- Weekly (1 week), Monthly (1 month), Quarterly (3 months), Semi-annually (6 months), Annually (1 year), Custom (positive N days/weeks/months/years), One-time prepaid fixed-term (no repeating charge).
- Quarterly means calendar arithmetic +3 months, NOT 90 days. Offer purchase/contract anniversary anchor and explicit calendar-quarter alignment (Jan/Apr/Jul/Oct with chosen due day); similar calendar alignment can be represented by anchor/rule. E.g. 15 Feb -> 15 May -> 15 Aug -> 15 Nov versus 1 Jan -> 1 Apr -> 1 Jul -> 1 Oct.
- Retain original anchor day: Jan 31 -> Feb 28/29 -> Mar 31; explicit last-day rule distinct from day 31; annual Feb 29 clamps and restores in leap years. Calendar-day arithmetic for weekly/daily, no DST duration bugs.
- Keep next payment, contract expiry and service expiry separate. End date inclusive; constrain future charges by known billing end unless user explicitly extends/renews. Disabling auto-renew does not cancel existing access. No automatic assumption of payment, cancellation or contract extension.
- For automatic billing, date rolls to next scheduled occurrence but history stays unverified; manual tracking can show overdue outstanding due dates separately. Distinguish due today, overdue, upcoming, ending, expired, archived and trial.
- Free trial may have zero introductory price and known post-trial price or unknown amount; don't treat unknown as zero. Basic trial end in P0; full price schedule in P1/P2.
- Rent supports monthly/quarterly/semiannual/annual/custom payment, contract dates and refundable deposit. Deposit excluded from cost; confirmed forfeiture may be explicit separate cost later. Payment date may differ from service date and contract boundary.
- Forecast bounded by requested date range; never generate endless occurrences. Separate optional explicit final payment from expiry.
- P1 payment ledger: stable occurrence ID, scheduled date, actual date, amount/currency, paid/skipped status, notes; effective-dated price/schedule changes preserve history. Idempotent confirmation, correction, deletion/archival semantics.

### P0 — Platform-specific billing date corrections

- Allow the user to select the platform's authoritative next payment date via a civil-date picker, or adjust the calculated date using -1/+1 day controls. Do not limit manual corrections to one or two days; support any valid date subject to schedule validation.
- Default to **This occurrence only / 仅调整本次**: persist an explicit date override keyed by stable occurrence ID, not by the displayed date. Preserve the original anchor and all subsequent unmodified occurrences.
- **This and future occurrences / 调整本次及以后**: create an effective-dated anchor revision starting at the selected occurrence, retaining prior schedule/history. Preview the new anchor day and month-end/calendar-quarter behavior; explicitly confirm if calendar-quarter alignment or last-day rule must change. Never rewrite prior paid records.
- **Fixed offset every cycle / 每个周期使用相同偏移**: store a signed billingDateOffsetDays relative to the nominal calendar occurrence (e.g. -1 means one calendar day early). Apply independently to each occurrence after month-end/leap-year resolution; never feed the adjusted date back into the next recurrence. For a single override, the explicit date replaces (not adds to) the offset result. Effective-dated anchor revisions and offsets must not accidentally double-apply the same correction; when re-anchoring, show whether an existing offset is retained or reset, defaulting to reset with an explicit preview.
- Example (monthly anchor Jan 15, 2027): moving Jan 15 to Jan 14 for this occurrence only yields Jan 14 / Feb 15 / Mar 15; re-anchor yields Jan 14 / Feb 14 / Mar 14; fixed -1 day also yields Jan 14 / Feb 14 / Mar 14 but retains nominal day 15. Distinguishing example: day 1 with fixed -1 yields the previous month's last day (Jan 31 / Feb 28 / Mar 31 for Feb/Mar/Apr nominal dates), whereas re-anchoring on Jan 31 follows a day-31 anchor. Quarterly offsets apply to the +3-month nominal schedule, never fixed 90-day intervals.
- Keep payment date, service expiry date, contract end date and actual payment date independent; permit direct expiry/contract date editing with validation. An early payment must not shorten access. In P0 adjusted scheduled date is not proof of actual payment; P1 actual ledger retains its own date and stable IDs.
- Reject ambiguous duplicate or out-of-order effective payment occurrences, invalid dates, and schedule changes conflicting with known billing termination or confirmed historical records; explain the conflict and preserve original state. Do not silently drop overrides. When editing recurrence rules, preview affected overrides and require explicit resolution for unmappable ones.
- Recompute upcoming/overdue status, countdown, forecast, in-app reminders and P1 ICS from effective dates. Retain nominal dates for explanation; keep normalized recurring cost unchanged by pure date corrections. Persist all rules in IndexedDB and lossless JSON backup; support reset of one correction or the ongoing offset independently.

Normalized estimates:
- n-month billing: monthly = amount/n, yearly = amount*12/n.
- n-year billing: yearly = amount/n, monthly = yearly/12.
- n-week/day billing: annualize with documented 365-day reference, amount*365/(7*n) or amount*365/n.
- Daily equivalent = annual/365. Clearly label as annualized run-rate, not actual calendar year charges. One-time prepaid fixed-term cost may be spread across its actual service days, shown separately from renewable run-rate.
- Actual period cost = recorded payments; forecast = scheduled charges in period, accounting for price changes and known end. No assumed payment record from advancing a date. Show ending commitments separately and document inclusion in run-rate.
- Example: rent CNY 10,800 per quarter => monthly 3,600, annualized 43,200, daily 118.36. CNY 7,200 refundable deposit excluded. Quarter starting 1 Jan 2027 next due 1 Apr 2027.
- Keep original currencies; P0 retains original per-currency totals and adds optional base-currency estimates using the [offline-first FX module](docs/fx.md); P1 adds historical/transaction-date valuation. Never silently omit or fabricate rates.

### Possession

Fields: stable id, name, categoryId, icon, currency, purchasePriceMinor, acquiredDate, optional firstUseDate, status (owned/sold/retired/archived), optional end date/resale proceeds, expected lifetime/target daily cost/notes, audit timestamps.
- Inclusive ownership days = civil date difference +1 from acquisition to today or disposal; purchase day=1. Reject future acquisition and invalid disposal dates. Sold/retired freeze final metric; archival is visibility, not automatically disposal.
- Net cost = original purchase + attributable costs - actual refunds/recovery/resale. P0 purchase and disposal proceeds, P1 dated maintenance/accessory/refund ledger; migrate resale exactly once. Allow negative net gain, no hidden clamp.
- Daily ownership cost = net cost / ownership days. Calendar holding cost, not actual use or accounting depreciation. Actual use count optional P2. Never use predicted resale in actual metric.
- Example 7,999 CNY acquired Jan 1 2026, as of Dec 31: 365 days, 21.92/day.
- P1 target days = ceil(netCost/positive targetDailyCost); 7,999 / 5 => 1600 days; handle already achieved/zero/negative cost; don't imply users should keep unwanted objects.
- P1 simulator: future holding horizon, optional projected maintenance/resale, comparison with actual metric, SVG curve including short/zero/negative values, 1/2/3/5-year presets. No invented future expense.
- Active item counts, net invested, sum of active daily rates per currency; never label as actual cash expenditure or combine with recurring costs without clear separate labeling.
- P2 warranty, local photos, usage count and cost per use.

### Categories and security
Editable categories with stable IDs, local icons, uncategorized fallback; confirm reassignment on deletion. Safe text rendering, http/https external management links only. No private data in URLs, logs or sample records. Validate input/import sizes, dates, IDs, currency, references and amounts.

## UX specification and wireframes

Mobile bottom tabs: Overview | Recurring | Items | Insights / 概览 | 周期支出 | 物品 | 统计. Desktop sidebar/top nav with responsive content. Settings from header. Rent is a recurring type, not separate navigation. Consistent accessible forms/dialogs, cancel/save and confirmed destructive actions; empty/loading/error states; fictional sample data opt-in.

Overview:
    LifeCost                               Settings
    Monthly recurring      Annual equivalent
    CNY 4,236                 ¥50,832
    Fixed expenses         Subscriptions
    ¥3,868                 ¥368
    Upcoming payments / Expirations
    Apartment rent      Jan 01    ¥10,800   1 day
    iCloud+             Jan 03    ¥21       3 days
    Active item net cost    Sum of daily rates
    ¥9,998                 ¥41.90/day
    Overview | Recurring | Items | Insights

All sample data illustrative. Separate upcoming payment/expiry event labels, 7/30-day horizon, drill-down, no double counting. Clearly explain normalized vs actual spending.

Recurring:
    Recurring expenses                         [+]
    Monthly equivalent                         ¥4,236
    All | Subscriptions | Fixed | Ending
    Search                         Sort: next due
    Apartment rent            ¥10,800 / quarter
    Next payment Jan 01 · Contract ends Jun 30
    iCloud+                      ¥21 / month
    Next billing Jan 03

- Filters type/status/category/currency; sort due date, expiry, name, price only comparable currencies.
- Detail: normalized month/year/day, amount/period, next due, status, auto-renew, service expiry, management link, notes; rent contract/deposit fields. History P1.
- Add/edit: name, category/type, currency/amount, billing preset including Quarterly, anchor mode, next date preview, renewal mode, optional contract/expiry/notes. Advanced options progressively disclosed. Show validation inline. Cycle progress only when meaningful.
- Date adjustment dialog (P0): tap next payment date in list/detail or use edit action. Display nominal calculated date, effective date, signed day difference, -1/+1 controls and direct date picker. Provide three scope choices (this occurrence only by default, this and future, fixed offset), preview the selected occurrence plus next three dates, show relevant anchor/offset warnings, restore automatic date/reset correction, Cancel/Save. Service and contract expiry have independent date editors. Bilingual, accessible, mobile-friendly; no native browser confirmation dialogs.

Items:
    Items                                      [+]
    Active | Sold / retired | All
    Search                         Sort: daily cost
    iPhone                            ¥21.92/day
    ¥7,999 · Owned 365 days
    Headphones                        ¥19.99/day
    ¥1,999 · Owned 100 days

    Item detail                                Edit
    ¥21.92/day · Owned 365 days
    Purchase price / Net cost / Acquired date
    Cost projection [P1] / Target [P1]
    Cost adjustments and disposal history [P1]
- Add/edit, disposal date/proceeds, archive, deletion confirmation, search/filter/sort. Label ownership days distinctly from actual use.
- P0 Insights basic recurring breakdown and item rates per currency; P1 richer chart and calendar.

Settings: language, theme, currency, date formats, backup/restore, sample data, storage status, clear all, install instructions for iOS Safari, Android and desktop as appropriate. No unsupported install promise.
- Versioned JSON canonical lossless backup; CSV readable exports with safe escaping and spreadsheet formula injection mitigation. Import validate first, preview counts/conflicts, confirm merge/replace, atomic commit/rollback. Stable IDs, identical records skipped, conflicts explicit, prevent duplicate payment records. Clear-all confirmation and backup prompt. Last export date is not proof of off-device backup. Do not store real data in bundled examples.

## Architecture
Suggested modules (adapt to justified framework):
    src/app/                 bootstrap, navigation, theme
    src/domain/dates/        civil calendar/recurrence
    src/domain/money/        exact amounts, currency, FX
    src/domain/recurring/    status, payment schedule, run-rate
    src/domain/items/        ownership, disposal, scenarios
    src/data/                IndexedDB, migrations, transactions
    src/features/            overview, recurring, items, insights, settings
    src/ui/                  accessible primitives, SVG icons/charts
    src/i18n/                en, zh-CN
    src/backup/              validation, JSON, CSV
    src/calendar/            ICS (P1)
    public/                  manifest, app icons
    tests/
    .github/workflows/

- Handle quota, storage denial, blocked upgrades, write failures visibly; refresh cross-tab changes and avoid duplicate writes. No silent data resets.
- Pages-safe hash navigation or equivalent; direct refresh and offline navigation. Version-scoped hashed assets, atomic precache, update affordance, preserve other apps' caches and user data.
- Accessible charts with textual equivalents; no heavy libraries for basic SVG.

## P0 prerequisite — remaining product UI prerequisites (pending review)

- Dates: all business date fields are picker-only, including billing anchors, effective payment dates, contract/service expiry, purchase/disposal and optional dates. Reuse the shared dateInput/calendar/dialog/virtual year and month selectors. The whole date field opens the calendar; no manual typing, paste, date keyboard or native date picker. Show localized date display with a canonical YYYY-MM-DD civil-date value. Today, optional Clear, Cancel, Confirm; enforce field-specific bounds and disabled days, restore focus, and preserve parent draft on Cancel. Keep existing recurrence correction +/-1-day actions as explicit calendar arithmetic, not text input.
- Settings: two tabs **General / 常规** and **Preferences / 业务** (business preferences). General: language, theme, first weekday, date format, installation, storage, backups, version. Preferences: enabled currencies, default entry currency, display base currency, cost display mode, FX management, category management and later business defaults. Reuse shared dialog, tab/segment primitives and layout; maintain stable height, scrolling body, keyboard/focus and translated accessible names; no silent data changes when switching tabs.
- When expanding beyond the sample, distinguish a versioned offline currency catalog (ISO 4217 plus approved regional/market codes and selected payment cryptoassets) from enabled choices and the default new-record currency. Initial suggested enabled set CNY, USD, EUR, GBP, JPY, HKD, CHF, CAD, AUD, SGD; locale may suggest the default without overwriting explicit choices. Users can search and enable every active circulating ISO 4217 fiat currency, approved practical regional/market codes (CNH, GGP, IMP, JEP), and only the eight approved payment cryptoassets defined in the [FX contract](docs/fx.md). Exclude precious metals, test/no-currency codes, fund units and other cryptoassets from new entries. Recheck official ISO maintenance data, effective dates and minor units on catalog updates; preserve retired codes used by historical/imported records. Do not confuse currency enablement with currency conversion. In business UI always show the catalog currency code (e.g. CNY 128.00 or USDT 19.995), not symbols. Fiat codes are three letters; approved crypto codes may have four letters. Never hardcode a three-character schema constraint. In Settings show code plus localized full name; searchable by code and names, enabled-first, no duplicates.
- Store the exact currency-specific minor-unit integer and versioned metadata precision (fiat ISO minor units and approved crypto scales up to 18 decimal places); never reinterpret an existing amount after catalog changes. Disable removes a code from new-entry options only, retains records, filters, totals, backup and editability of existing entries. Protect the last enabled code, default entry currency and display base currency; choose replacements explicitly if disabling either selected code. Preserve imported known but disabled/retired currencies; reject unknown or invalid money safely, with clear conflict explanations. Keep original totals separate by currency; New screens must reuse base-currency valuation and manual dated FX as specified in the [FX contract](docs/fx.md). Include business preferences in versioned portable backup/migration; no network required at runtime.
- Acceptance before full P0: date fields open on entire hit area and cannot be typed into; nested picker cancel/confirm and leap/month boundaries; General/Preferences navigation works at 320px, both languages and themes; enable a non-default zero- and three-decimal currency, create/edit/import/export, disable without data loss, reload offline, validate precision, code-only display and full names in Settings. Update catalog, design system, data schema, tests and Gallery before feature expansion.

The P0.FX foundation is deployed. Apply the [currency and FX contract](docs/fx.md) and [acceptance findings](FX-REPORT.md) when implementing additional product screens. Preserve forecast, recorded spending, normalized rates and holding costs as separate measures. Only compare in a common base with full coverage or within original-currency groups. Historical queries in P1.4 must match the requested date and pair, disclose carry-forward dates and preserve historical evidence separately from latest estimates.

## Ordered development checklist

### P0 — Complete offline MVP
Foundation handoff · [evidence and limits](docs/foundation-acceptance.md) · [review gate](FOUNDATION-TODO.md). P0.1 bootstrap, P0.2 domain essentials and P0.4 shared shell/control groundwork are implemented for the sample. Recheck their integration when adding real screens. Existing product acceptance below remains required. Do not start remaining work before design approval.

- [ ] P0.3 Extend the validated IndexedDB layer with editable category/reassignment flows and remaining settings. Verify migration against future schemas.
- [ ] P0.5 Extend the monthly/quarterly add and edit sample to full recurring CRUD, archive, subscription and rent types, all interval presets including quarterly/custom/one-time, date preview, renewal/expiry/contract/deposit, run-rate and filters; implement all three date adjustment scopes, picker-only date selection, +/-1-day controls, future preview and independent expiry editing.
- [ ] P0.6 Item CRUD, ownership days, daily cost, disposal/resale, filters, archive.
- [ ] P0.7 Overview, upcoming payment/expiry lists, minimal Insights, original per-currency totals plus optional base-currency estimates in the three display modes, drill-down.
- [ ] P0.8 Extend the verified JSON preview/merge/replace sample with full conflict UX, CSV exports, sample data, clear-all, settings and backup guidance.
- [ ] P0.9 Add installation help and persistence guidance. Recheck offline workflows and safe upgrades on all completed screens and real devices.
- [ ] P0.10 Expand bilingual foundation READMEs to full MVP usage. Run release gates, publish when authorized and verify live Pages.

Acceptance: monthly subscription, quarterly rent including refundable deposit, and item can be created/edited; dates and daily/monthly/yearly costs correct; language/theme switch; archive/dispose; backup/restore; edit offline; upgrade without data loss. All three date correction modes survive reload and backup/restore; adjusted dates drive upcoming/overdue lists without altering service expiry or normalized cost. No account or mandatory network. Optional reference FX estimates with offline/manual fallback; no real-time trading feed.

### P1 — Analysis, lifecycle and calendar
- [ ] P1.1 Actual payment ledger, effective-dated price/interval revisions, confirm/skip/correct, bounded 12-month projection; distinct actual, forecast, annualized costs.
- [ ] P1.2 Item expense/refund adjustment ledger, resale migration once, historical cost detail.
- [ ] P1.3 Interactive cost simulator, target daily cost, SVG curve and scenario comparisons.
- [ ] P1.4 Historical/transaction-date FX, actual settlement-rate evidence, on-demand historical cache and reproducible historical valuations; extend the P0 FX contract without rewriting originals.
- [ ] P1.5 Upcoming month/list calendar and ICS export for payment/contract/service expiry; stable UID, escaping, all-day DTSTART/DTEND exclusive, optional VALARM; explicit bounded occurrences when recurrence may drift. Explain imported events don't automatically follow edits; re-export instructions.
- [ ] P1.6 Insights charts: category composition, actual payment totals, future bills, item cost/duration rankings, disposal summaries; payment CSV.
- [ ] P1.7 Verify domain/migration/offline/ICS flows, publish.
Reminder limitation: pure static offline PWA cannot guarantee alarms while closed. Use in-app reminders and user-imported system calendar alarms where supported; never present a background timer as reliable.

### P2 — Refinements
- [ ] Trial-to-paid and promotional pricing UI built on shared schedule model.
- [ ] Warranty expiry, actual usage count and cost per use.
- [ ] Optional compressed local photos, size/quota safeguards, backup inclusion.
- [ ] Editable presets, bulk operations only if useful; no mandatory network.
- [ ] Evidence-based UX, accessibility and performance improvements.

### P3 — Evaluate only, not automatic implementation
- [ ] Optional encrypted portable backup with vetted Web Crypto and recovery limitations.
- [ ] Optional cross-device sync/accounts/family sharing, separate security and conflict design.
- [ ] Shared subscription personal cost allocation.
- [ ] Reliable server-backed notifications only with explicit backend approval.

## Verification and release
- Unit: Jan31 clamp/restore, leap years, calendar-quarter alignment and rolling quarters, quarterly/semiannual/yearly/custom/one-time, DST civil days, inclusive expiry, overdue/ending, deposit excluded, exact currencies/rounding, net ownership including negative, disposal freeze, target rounding, missing FX, forecast vs actual. Date correction cases: single occurrence +/-1 or arbitrary date, subsequent cycles unchanged; re-anchor preserves history, fixed offsets across month/year boundaries and leap years without cumulative drift; override precedence and reset; quarterly and last-day behavior; conflict/duplicate detection; independent service expiry; adjusted status and forecast.
- Integration: create/edit/reload/archive, invalid import no mutation, duplicate restore, category reassignment, migration and SW update preserve data; P1 payment idempotence and historic price preservation. Verify date adjustment dialog previews, save/cancel/reset, reload, lossless backup/restore and migration of date correction metadata; P1 ICS uses effective due dates.
- Browser smoke (Playwright or equivalent): mobile/desktop, language/theme, navigation/forms/dialog/keyboard, no overflow, offline reopen/write, static base path and refresh. Representative WebKit/Chromium where available; report untested platforms. Do not run exhaustive combinatorial tests for every small change.
- Gate: typecheck, focused tests, production build, version/cache consistency and essential asset links. Measure initial compressed JS/CSS, cache size and representative startup; initial JS target <=150 KiB gzip where practical, not a fabricated result.
- GitHub Actions Pages deployment; verify https://everyday-kit.github.io/LifeCost/ , latest version, assets/SW scope and critical online/offline flows. If settings/permissions block deployment, document blocker rather than claim success.

## Execution and recovery
- Follow P0 -> P1 -> P2 in order; implement only explicitly requested phases. P3 requires separate approval.
- Create PROGRESS.md when implementation starts: phase/task IDs, branch/base commit, completed/in-progress items, decisions, changed files, test results, known blockers, next step and deployment status.
- Update PROGRESS.md before/after each meaningful stage; use incremental commits, preserve unrelated changes and inspect latest main before merging. On interruption, resume from verified commits and progress, not assumptions.
- Bump version for each application-code release/commit as per Everyday-Kit conventions and ensure SW assets match. Documentation-only initial planning commit is exempt.
- Finish with necessary tests and Pages verification. Remove completed TODO entries and temporary PROGRESS.md only after confirming completion; keep pending phases and durable architecture/usage notes in README/docs. Do not delete unresolved blockers.
