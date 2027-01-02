# Authoritative foundation semantics

See src/domain and tests/domain.test.mjs. Canonical civil strings from 1000-01-01 to 9999-12-31 sort lexically. Local today comes from the application clock, never from parsing a UTC date. Count both service/holding endpoints. Stop at disposal even if archived. Net purchase less actual recovery can be negative. Daily holding cost measures calendar days, independent of use. 7,999 CNY over 365 days gives exactly 799900/365 fen, displayed 21.92 CNY. This corrects the original truncated example.

Store nonnegative amounts as canonical strings of up to 24 fiat or 42 crypto minor digits. Use signed BigInt and rational intermediates. Apply nearest rounding with ties away from zero only at display. Currency metadata in catalog.ts. Unknown trial amounts remain null and are excluded from known subtotals. [FX conversion and evidence](fx.md) keep missing rates unknown and manual rates directed.

For amount P per n units, annual rate is 365P/n (days), 365P/(7n) (weeks), 12P/n (months) or P/n (years). Divide annual by 12 or 365. Sum unrounded by currency. Include nonarchived commitments through inclusive billing/service end, including ending commitments. Prepaid is separate over service days. Rent CNY 10,800 quarterly gives 3,600 monthly, 43,200 annually, 118.36 daily excluding 7,200 refundable deposit. Resolved bills leave the scheduled forecast.

Occurrence ID = stable record ID plus colon and zero-based original ordinal. Never renumber after corrections or migration. Resolve each index from the active rule's origin. Clamp original day then restore, or force last day. Calendar quarter requires Jan/Apr/Jul/Oct anchor and three-month step. Rolling quarter can start in February. Apply signed days after calendar resolution. Explicit override replaces offset. Apply inclusive billingEnd to effective dates. Contract/service dates and renewal intent are independent, no implicit access extension. Manual overdue requires explicit outstanding input. Automatic next due includes today.

correct returns a copy, affected overrides, offset and up to four dates. Single null resets that override. Offset zero resets ongoing offset. A later offset keeps the original calendar origin even when effective in February. Future anchor defaults to resetting offset. Changing alignment requires confirmation. Conflicting later revisions, locked history, invalid ordering, termination or unresolvable overrides reject without mutation. Explicitly reset or resolve them before retrying. Forecast span capped at 3660 days. See tests for Jan 15 → Jan 14 in all three modes and independent access dates. Editing an original schedule with corrections requires an explicit review and reset. Use a future correction to preserve earlier dates. Manual tracking associates at most one outstanding reminder with a stable ordinal. A recurring non-renewal requires an explicit final billable date. Contract and access dates never implicitly renew or move a charge.

## P0 aggregation

The 7 and 30 day event ranges are [today, today + N − 1] in local civil days, capped at the last representable date. Generate each charge once via forecast. Include known one-time charges in the event window. A service, contract or billing expiry contributes no charge. Outstanding reminders before today stay in a separate list. Never infer settlement after midnight. A confirmed override owns the effective date even when a rule also has an offset. Retaining an offset during re-anchoring subtracts that offset once from the selected effective date to recover the new nominal anchor.

Group run-rates by original code before FX or display rounding. Unknown trial prices remain visible in excluded counts. Subscription, Contract, Recurring Bill and Other partition recurring totals. Ending commitments overlap that partition and are shown only for context. Archived or disposed items do not contribute to active ownership summaries. Sum individual daily fractions directly. Never divide the combined net cost by the combined or oldest duration.

## Expense type and purpose

[Expense types](../src/domain/expense-types.ts) describe the nature of the commitment. Category describes purpose. Each expense has one of each and any pairing is valid. Use Housing with Contract for a new lease. Insurance and long-term services can also be contracts. Recurring Bill allows an estimated amount which can be edited as a current assumption. Only explicit decisions create actuals. Changes never create automatic payments. Automatic debit and manual payment describe the existing automatic and manual modes. The none mode still requires a final billable date for repeating schedules.

| Stable category IDs | Suggested type on entry |
| --- | --- |
| housing, insurance, education | contract |
| utilities, telecom | bill |
| subscriptions, software, cloud, fitness | subscription |
| transport, health, food, pets, finance, other, legacy and custom IDs | other |

The initial purpose is other. A user change of type pins it for that draft. Changing purpose during editing cannot reclassify the record. No type affects charging dates, status, deposits, corrections, renewal, FX, precision or eligibility. Partition eligible rows by type or category ID. The same record may be viewed in each partition. Never add those views together or sum rounded subtotals. Treat the ending subset as context.

## Actuals and planned amounts

Use the original zero-based ordinal for all exceptions, decisions and changes. The latest applicable price change supplies amount, code, interval and a new anchor. Its offset starts at zero. Subsequent date rules use the same ordinal space. Known billing end is inclusive. Reject a change on a past occurrence or across an existing decision, later change, correction or override. A regular edit corrects the original assumption only before history. New terms preview four bills, forecast and normalized rate. Manual reminders still track one unresolved occurrence. Undo restores an originally tracked reminder when manual tracking remains available and free. Otherwise it restores an ordinary unresolved bill.

Only a confirmed actual amount, currency and civil payment date count toward cash. Paid zero counts, a missing record does not. Skips have no cash fields. A late payment belongs to its actual month. The default history filter spans today minus 31 days through the last day of the projection. Change both bounds for older backfill. The dashboard and Insights retain archived actuals. Parent deletion cascades only on confirmation. A confirmed occurrence must still match its saved plan and due date. The forecast excludes resolved occurrences and archives and uses [today, today + 12 calendar months), clipping to 9999-12-31. Zero and unknown never share an encoding. Never infer payment from renewals, expiration, correction or the device clock.

Use purchase plus maintenance, accessories and other costs less refunds, resale and other recoveries. Each event owns a nonnegative amount and code. Zero is explicit. One sale on the disposal day, corrections in the history editor. Remove a sale before changing disposal. A later refund or recovery changes net while duration remains frozen. Original net and daily measures are per currency. Only a completely covered valuation can drive a combined target. An item with multiple currencies is unranked by amount. Rank single-code daily fractions within each currency. Active, disposed and archived populations stay separate.

Simulations use the selected baseline plus optional projected expenses less projected recoveries. Calendar presets are anniversaries from acquisition. Total days include both endpoints, at least the existing holding duration. A disposed projection is hypothetical. For positive daily target T and projected net n/d, required days are max(1, ceil(n/(d×T))). Remaining days cannot be negative. No projection writes a business fact. Future amounts have no invented default.

Cash charts use original codes. A missing month leaves a gap. An explicit zero plots a point. The recorded monthly mean divides recorded totals by all calendar months touched, including partial months. Forecast unknowns are separately counted and suppress that month's point for the affected currency. Recurring groups use one current parent category or type per record. Reclassification changes grouping, never amounts. The two partitions overlap. No category or type total is added to its own overall total.

## Calendar interchange

Calendar shows actual dates, skipped due dates, unresolved due states, configured payment reminders and independent end dates. Archive retains past decisions and removes future plans. ICS represents at most 2,000 explicit unresolved bills and independent expiries across 367 inclusive civil days. UID derives from parent, event kind and ordinal or end marker, independent of date and language. Use RFC 5545 date-only DTSTART, exclusive next-day DTEND, UTC DTSTAMP, escaped text and 75-octet physical lines. Fail the whole export when a next day cannot be represented. Optional display alarms are client-dependent. No calendar sync or background wake-up guarantee.
