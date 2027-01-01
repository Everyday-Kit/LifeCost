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

- Allow the user to enter the platform's authoritative next payment date directly via a civil-date picker, or adjust the calculated date using -1/+1 day controls. Do not limit manual corrections to one or two days; support any valid date subject to schedule validation.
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
- Keep original currencies; P0 group totals per currency; P1 optional manually entered dated FX (1 source = X base), clear missing-rate warning and original totals, never silently omit or fabricate rates.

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
    ¥4,236                 ¥50,832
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

## Foundation UI follow-up — Custom Select, ComboBox, date picker and Settings (S0–S5)

Execute this explicitly requested foundation work before remaining product P0–P3 tasks. Follow AGENTS.md and existing design/component/dialog contracts. Do not start unrelated business features. Use PROGRESS-SELECT.md to record decisions, test evidence, commits, blockers and interruption recovery. Review the shared gallery before integrating feature screens.

### S0 — Audit and component contracts
- [ ] Inventory all native selects, editable select-like controls, date-picker month/year controls and their callers in src/ui, features, settings, gallery and tests. Record existing value/validation/change/disabled/focus semantics and avoid a second parallel control implementation. Review TimeAtlas's shared Select/ComboBox approach where accessible, but adapt to LifeCost's native DOM and dialog contracts rather than copying unrelated code.
- [ ] Define a reusable typed option contract (stable value/id, localized text, optional local SVG icon, disabled flag and optional group), separate displayed label from persisted value, and document selection/change, controlled updates, empty values, error and cleanup semantics. Keep icon support optional rather than making separate icon-only variants.

### S1 — Shared Select, ComboBox and popup infrastructure
- [ ] Implement Pure Select (non-editable, with optional leading icon and selected option icon) and ComboBox (editable input + dropdown, optional leading icon and arrow, optional predefined choices, filtering and custom-value policy). Both reuse OptionList and common popup positioning/lifecycle; no page-specific dropdown styling. Support text-only, icon+text, disabled options, grouped options, selected indication and empty results. Use stable IDs rather than labels for selection. When free text is allowed, match a unique exact preset label consistently; ambiguous labels must not silently change identity. Keep custom text distinct from preset IDs and never commit partial IME composition.
- [ ] Shared design: normal control outer height 34px, radius 8px, button and field typography per current tokens (retain iOS editable 16px safeguard), single 2px inset focus outline, danger precedence, theme-consistent border and SVG icons. ComboBox is one visual control with no double border; optional leading icon and trailing arrow are integrated. Labels, action text and option text are not selectable; editable input text and ordinary data remain selectable. No new dependency or scattered hard-coded sizes.
- [ ] Popup defaults: no title, width follows trigger, maximum height about 60% of available viewport capped by usable space, opens above/below based on measured room, internally scrollable, selected option visible on open, handles resizing/scrolling/visualViewport/keyboard and safe areas. For modal content mount within the active native dialog/top-layer-compatible boundary; avoid overflow clipping without escaping modal focus isolation. Only one option panel active per context; close on outside press, Escape (consume before parent dialog), parent dismissal, selection or invalid anchor. Preserve scroll and restore trigger/input focus appropriately without unsolicited mobile keyboard activation.
- [ ] Implement accessible combobox/listbox semantics, labels, expanded state, active descendant or equivalent consistent focus pattern, Arrow Up/Down, Enter, Escape, Home/End, type-ahead for pure select without editable text, Tab traversal and disabled option skipping. Editable mode supports native text selection, composition events, filtering after IME composition, appropriate keyboard input and explicit commit policy. Test mouse, touch and keyboard; avoid global event interception or accessibility regressions.
- [ ] Handle large option ranges efficiently: lazily prepare options on open, use bounded rendering/windowing if measured need (especially 9,000 calendar years); preserve stable accessible selection, keyboard navigation and reachability of all allowed values. No eager thousands of DOM nodes on startup; no increased performance budget or arbitrary truncation of valid years.

### S2 — Replace existing dropdowns and gallery coverage
- [ ] Migrate existing category, currency and gallery native selects and any other production dropdown found in S0 to the shared Pure Select/ComboBox as appropriate. Preserve stable stored IDs, amount validation and currency-change confirmation; selecting a different currency must not bypass draft protection. Existing form and data behavior must remain unchanged. Remove obsolete native-select styles/implementations only after all callers are migrated. Do not replace unrelated text or number fields with ComboBox unnecessarily.
- [ ] Gallery demonstrates text-only Select, Select with icons, ComboBox with/without leading icon, options with/without icons, search/custom value, disabled/invalid/empty cases, long labels, large year range, nested dialogs and keyboard behavior in both languages and themes. Verify actual computed geometry and focus rings.

### S3 — Existing DateInput calendar migration
- [ ] Reuse the completed shared Pure Select for both calendar month and year in src/ui/date.ts. Year is strictly selection-only (no editable input, no numeric keyboard); month is also selection-only. Preserve existing previous/next buttons and compact aligned layout, current month/year selection and navigation semantics. Month labels are localized; year list is ordered numerically, derived from the existing min/max civil-date bounds (domain currently 1000–9999), initially scrolled to the current year. Disable unavailable months at boundary years, clamp cursor to an allowed calendar date range as appropriate, distinguish disabled dates from browsing, preserve existing selection until explicit Confirm and preserve parent draft on Cancel.
- [ ] Preserve civil-date arithmetic, leap-year/month-end behavior, minimum/maximum dates, disabled predicates, adjacent-month dates, optional Clear, Today, keyboard day/grid navigation (including Home/End with chosen week start, Page Up/Down), nested dialog close and focus restoration. Do not change the outer DateInput editing policy, billing calculations or backup schema as part of this migration.
- [ ] Test year and month list selection, keyboard type-ahead without editing, 1000/9999 and constrained year ranges, leap dates, month boundaries, disabled days, opening/closing lists without dismissing date dialog, no unwanted keyboard, Confirm/Cancel and no parent draft mutation.

### S4 — Settings refinements and persisted week start
- [ ] Version section must be a single horizontal row: `版本 270102-xxx [可离线使用]       [检查更新]` / `Version 270102-xxx [Offline Ready]       [Check Updates]`. Remove the separate label row; preserve 14px/600 control-label style, current status state machine and 34px button height. Keep number and label together, compact spacing, right-aligned update action, and no wrapping/overflow at normal supported widths. Validate 320px in both languages and all update states; use compact localized status/action copy if needed while retaining full accessible names, no global font shrink or hidden functional controls.
- [ ] Add a global Settings section `Week Starts On / 每周起始日` with segmented choices `Sunday / 星期日` and `Monday / 星期一`. Persist as a validated local preference using existing preference helpers, independent of language once explicitly selected; default to existing locale convention (English Sunday, Simplified Chinese Monday) until a choice is saved. Invalid/missing preference falls back safely, storage failure uses existing feedback. Do not change data schema or financial recurrence semantics.
- [ ] Apply the preference to every DateInput calendar, weekday header ordering, leading/trailing cells and keyboard Home/End calculations; use a shared week-start getter/helper so future calendar views can reuse it. Changing language must not overwrite a saved preference. Verify reload, offline reopen, both languages/themes, Sunday/Monday and month/year boundary layouts.

### S5 — Regression, release, documentation and cleanup
- [ ] Run TypeScript checks, unit tests, build, asset/cache verification and full independent Chromium/WebKit gallery and browser suites. Update tests that intentionally relied on native select DOM or year text input to exercise the new user-facing contract, without weakening existing behavior/geometry assertions. Include 320/360/390/430/768/1280 widths, nested dialogs, overflow, focus, disabled and invalid controls, IME composition, mobile keyboard/viewport, outside dismissal, backup/restore, safe update, offline data entry and preference persistence.
- [ ] Compare before/after initial compressed JS/CSS, cache size, startup and opening large option lists. Keep initial page interactive, lazy-load/build option data as appropriate and do not increase budgets to bypass failures. Record actual test and device limitations; do not claim iPhone hardware or accessibility verification from desktop emulation.
- [ ] Update permanent docs/design-system.md, docs/component-contracts.md, docs/dialog-system.md, testing strategy and gallery with final behavior, including single-row Version and locale-independent week-start preference. Record outcome in docs/select-acceptance.md. Increment VERSION for code release, use existing CI/Pages workflow and verify published version/assets/offline where possible.
- [ ] After completion and verification, remove this completed S0–S5 section from TODO.md and delete temporary PROGRESS-SELECT.md. Preserve all unrelated product P0–P3 items and FOUNDATION-TODO review gates; retain any genuinely unfinished tasks with explicit reasons and next steps, and keep permanent docs/tests/report. Do not delete TODO.md itself.

## Ordered development checklist

### P0 — Complete offline MVP
Foundation handoff · [evidence and limits](docs/foundation-acceptance.md) · [review gate](FOUNDATION-TODO.md). P0.1 bootstrap, P0.2 domain essentials and P0.4 shared shell/control groundwork are implemented for the sample. Recheck their integration when adding real screens. Existing product acceptance below remains required. Do not start remaining work before design approval.

- [ ] P0.3 Extend the validated IndexedDB layer with editable category/reassignment flows and remaining settings. Verify migration against future schemas.
- [ ] P0.5 Extend the monthly/quarterly add and edit sample to full recurring CRUD, archive, subscription and rent types, all interval presets including quarterly/custom/one-time, date preview, renewal/expiry/contract/deposit, run-rate and filters; implement all three date adjustment scopes, direct date entry, +/-1-day controls, future preview and independent expiry editing.
- [ ] P0.6 Item CRUD, ownership days, daily cost, disposal/resale, filters, archive.
- [ ] P0.7 Overview, upcoming payment/expiry lists, minimal Insights, per-currency totals, drill-down.
- [ ] P0.8 Extend the verified JSON preview/merge/replace sample with full conflict UX, CSV exports, sample data, clear-all, settings and backup guidance.
- [ ] P0.9 Add installation help and persistence guidance. Recheck offline workflows and safe upgrades on all completed screens and real devices.
- [ ] P0.10 Expand bilingual foundation READMEs to full MVP usage. Run release gates, publish when authorized and verify live Pages.

Acceptance: monthly subscription, quarterly rent including refundable deposit, and item can be created/edited; dates and daily/monthly/yearly costs correct; language/theme switch; archive/dispose; backup/restore; edit offline; upgrade without data loss. All three date correction modes survive reload and backup/restore; adjusted dates drive upcoming/overdue lists without altering service expiry or normalized cost. No account or live FX.

### P1 — Analysis, lifecycle and calendar
- [ ] P1.1 Actual payment ledger, effective-dated price/interval revisions, confirm/skip/correct, bounded 12-month projection; distinct actual, forecast, annualized costs.
- [ ] P1.2 Item expense/refund adjustment ledger, resale migration once, historical cost detail.
- [ ] P1.3 Interactive cost simulator, target daily cost, SVG curve and scenario comparisons.
- [ ] P1.4 Manual dated FX/base currency, missing-rate and stale-rate labels; preserve originals.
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
- [ ] Optional online FX with timestamp/offline fallback.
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
