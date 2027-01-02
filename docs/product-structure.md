# Product map

The table is a low-fidelity wireframe. Read each mobile cell from top to bottom. The four hash routes share a reading width up to 960px. Paired metrics adapt to the available width.

| Route / entry       | Mobile below brand and Settings                                                      | Desktop below brand, four links and Settings | Flow                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------- | ----------------------------------------------------------------------------------------- |
| #overview 概览      | Monthly · annual by currency / next payments / expirations / active item costs       | Paired metrics and stacked events     | Event → corresponding detail                                                              |
| #recurring 周期支出 | Title + Add / monthly per currency / filters / amount and period rows with next date | Summary above list with actions at right     | Row → detail → Edit or pencil → Edit                                        |
| #items 物品         | Title + Add / status filters / net daily amounts with days held                      | Filters, list and detail dialog       | Row → purchase, recovery, disposal → Edit                                                 |
| #insights 统计      | Recurring by category or type / daily holding rates                              | Category and ownership sections         | Expand category → detail                                                              |
| Settings 设置       | Language and appearance / data / offline and version                                 | Centered scrollable panel                    | JSON file → review counts and conflicts → confirm or cancel                               |
| Add or edit         | Title × / labeled fields / preview / Cancel, Save                                    | Same centered panel                          | Name, category, amount, period and date → review → save. Items use acquisition and price. |

Mobile bottom bar follows route order with safe inset. Desktop navigation replaces it. Page scrolls under a sticky header with space reserved for navigation. Cards stack, rows wrap before text shrinks, including at 320px. Hash-only links survive Pages refresh. Empty/unknown route opens Recurring. No record IDs or drafts in URLs. Back dismisses top panel before changing pages. Settings and edit sessions are transient. Reload may lose unsaved input after browser warning.

Lead with amount + catalog code + period, then event date and text status, then notes and secondary actions. Rent belongs to Recurring. Never combine currencies. Annualized recurring rates, scheduled forecast, verified cash, refundable deposits and inclusive calendar holding costs are independent measures. Service end, contract end and due are distinct events. Never infer payment.

## State priority

| English                | 中文                     | Tone                    |
| ---------------------- | ------------------------ | ----------------------- |
| Archived               | 已归档                   | muted                   |
| Overdue                | 已逾期                   | danger                  |
| Expired                | 已到期                   | muted                   |
| Due Today              | 今日应付                 | warning                 |
| Ending                 | 即将结束                 | warning                 |
| Trial                  | 试用中                   | info                    |
| Upcoming               | 即将应付                 | info                    |
| Active                 | 生效中                   | success                 |
| Owned / Sold / Retired | 持有中 / 已售出 / 已停用 | success / muted / muted |

First applicable label wins for summary. Independent events retain their own dates and states. Archive hides without disposal. Use text with color. Show empty guidance and add where available, centered loading, persistent errors with recovery where possible, disabled controls for unavailable actions and an explicit cache state. Offline allows local changes. Use dialogs for short tasks, nested confirmations for destructive changes or dirty exits, separate pages for keyboard-heavy long flows, inline only for simple low-risk choices. Tab, Enter, Escape and touch share the same validation and dismissal contracts.

## P1 extensions

The four routes and toolbar are unchanged. Overview adds month-to-date recorded cash and Calendar. The calendar retains day selection while opening details. Recurring detail holds full-term payment totals, a twelve-month scheduled projection and a bounded list for backfill, payment correction, skip, undo and future changes. Item detail separates actual entries from simulation. Preferences holds the only public history request. General includes a separate History CSV.

Insights uses the shared Recurring and Items segments. The recurring side retains monthly run-rate drill-down, adds a date filter and search for actuals and a separate future projection. Items displays active totals plus lifetime comparisons by population and currency. Deferred modules are part of the offline inventory. The open page can be used without a service request.

## P2 entry points

Recurring add/edit → Pricing Phases. Recurring detail → current and regular terms, planned bills and actual history. Items edit → Usage Tracking. Item detail → usage, correction, independent warranties and Save as Preset. Both new editors expose Choose Preset when that family has templates. Preferences contains Presets and Categories. Select Records is local to an existing list. Overview and Calendar aggregate expiry events. Insights keeps the same two tabs, with upcoming transitions, unit cost populations and warranty dates. No additional route, media handling, account or background service.
