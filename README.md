# LifeCost

[Open LifeCost](https://everyday-kit.github.io/LifeCost/) · [简体中文](README.zh-CN.md) · [Roadmap](TODO.md) · [P0 acceptance](P0-REPORT.md)

LifeCost tracks recurring commitments and the daily cost of owning items in this browser. Start with your own data or choose **Settings → General → Add Examples** for three fictional records. Nothing is inserted automatically.

## Using LifeCost

**Category** describes what you spend on and can be customized. **Type** offers four choices. Subscription highlights renewal and trial status. Contract highlights dates and a refundable deposit. Recurring Bill uses an estimated amount and payment method. Other keeps the general form. For example, Housing can cover a lease under Contract and a variable charge under Recurring Bill. Choose either field first. On a new expense the category suggests a type until you change Type yourself. Existing expenses always retain their type when you change category.

1. **Recurring** opens by default. Choose **Add Expense** and enter the amount in its original currency. Pick weekly, monthly, quarterly, semiannual, annual, custom days/weeks/months/years or a one-time prepaid term. Select dates in the calendar. Check the main fields and **Dates and Options** for service and contract dates, last billable date, refundable deposit, trial, reminders, link and notes. For a trial, a blank price is unknown, zero is a known price.
2. For quarterly rent of CNY 10,800 and a refundable CNY 7,200 deposit, the run-rate is CNY 3,600 per month, 43,200 per year and 118.36 per day. The deposit stays outside cost. A February 15 anniversary bills again on May 15. Calendar Quarter needs a January, April, July or October anchor. The original day returns after a short month. Last Day of Month follows the month end explicitly.
3. Tap a due date to pick the platform date or step one day. **This Occurrence Only** overrides one ordinal. **This and Future Occurrences** revises the anchor and resets the offset unless you retain it. **Fixed Offset Every Cycle** shifts each nominal date independently. Review the next four dates and resolve conflicts before saving. Reset individual overrides or the ongoing offset separately. To stop future billing, use the inclusive last billable date. Contract and service dates remain independent.
4. **Details** shows original terms, corrections and archive/delete actions. Under manual renewal, track a bill as outstanding to surface overdue reminders. Removing the marker makes no payment entry. Use search and filters to find archived records. Prices are compared within currency groups.
5. **Items** counts both acquisition and disposal days. Purchase less actual recovery divided by ownership days can be negative. A sale or retirement freezes the result. Archiving only hides the record from active totals. For example, CNY 7,999 over 365 days is CNY 21.92 per day.
6. **Overview** separates annualized recurring costs, overdue markers, 7 or 30 days of scheduled bills starting today, expirations, and active holding costs. Day and week rates use a 365-day year. Known commitments count through the final billing or service day. Prepaid service has a separate daily rate. **Insights** groups monthly costs by category or type and lists active item rates. Open details to inspect the source. Scheduled amounts are estimates. There is no payment ledger or background alarm.

## Currencies and privacy

The toolbar shows the language you can switch to. Select the footer rate date or the no-rates label to request a fresh batch. The dates reflect observations across cached rates. Check Preferences for individual dates and the last fetch time.

**Settings → Preferences** manages categories, enabled codes, default entry currency, display base and Original, Converted or Mixed display. New lists offer 17 item and 15 recurring choices. Upgrades retain broader Home and Digital categories where present. Removing a category requires confirming reassignment, including archived records. The header currency changes the display base only. Disabled currencies remain in old records. Original minor units stay exact. Estimates sum unrounded amounts and identify missing or stale rates. Manual rates apply in one direction. Automatic updates are off by default. Refresh sends a fixed public USD request to Frankfurter, exposing ordinary network metadata including IP but no records. [FX policy](docs/fx.md)

## Back up and work offline

**General** controls language, theme, week start and date display. Export unencrypted JSON and keep a private copy off-device. Review counts and conflicting values before import. Merge skips identical records and blocks divergent IDs or manual pairs. Replace and Clear All Data require confirmation. Clear resets business data and FX preferences, retaining device appearance and public caches. JSON v5 preserves the category list, currency preferences, manual rates and explicit outstanding markers. Imports from v1–v4 convert rent to contract while keeping the original category. Older apps cannot open v5. Imports never grant network consent. CSV is a readable export only. Import columns as text in spreadsheets to preserve precision.

First visit requires network. Wait for **Offline Ready** before disconnecting. Use **Installation and Storage** for device instructions and to request persistence where supported. Use the footer or Settings to check for updates. Each browser profile or installation may have separate storage. Clearing site data, loss, eviction and private sessions can destroy records. Other apps on this origin share its security boundary. No account, telemetry or remote sync.

## Development and publishing

Use Node 24 and run `npm ci`, then `npm run dev`. Open the printed /LifeCost/ URL. Append gallery.html for the development-only Gallery. Use `npm run build` and `npm run preview` for offline tests on a separate origin. Read [AGENTS](AGENTS.md), [architecture](docs/architecture.md), [schema](docs/data-schema.md), [domain rules](docs/domain-rules.md) and [tests](docs/testing-strategy.md). Main application changes run fast checks then deploy and compare every live file. Root Markdown, docs and root LICENSE alone skip publishing. Pull requests only verify. Manual full_validation adds both browser engines.
