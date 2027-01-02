# P0 recovery
main 4895b0183dc9ac519e5bb4d754d9b35a47cb652f · 270102-023. Owner requested full P0 release. Latest main verified via GitHub and git. Push staged commits together after release checks, no interim production builds.
- In progress: shared prerequisites. FX and two Settings sections shipped. Remove manual date entry, support related same-currency amounts. Preserve validated JSON v2 and DB v2 where possible.
- Queue: .3 categories/preferences & migration, .5 recurring, .6 items, .7 overview/insights, .8 portability, .9 installation/upgrades, .10 release/docs. Check git log and next entry after interruption. Physical hardware unavailable in this workspace.
- 024 shared UI passed check, 21 tests, build/inventory, smoke, both engines Gallery, calendar, FX and offline KRW/KWD round-trip. Picker-only and linked money in src/ui and Gallery. Next .3.
- 025 .3 passed check/unit/build/verify and Chromium/WebKit storage, settings, precision and category reassignment including cancel. No upgrade required for categories. Next .5 recurring.
- 026 .5 recurring CRUD, filtering, editor and corrections in features. Explicit manual marker uses v3 only when present. 22 tests, smoke, gate, billing and audit in both engines passed after correcting the re-anchor fixture. Next .6 items.
- 027 .6 shared forms/actions and items with disposal, frozen inclusive days, archive and deletion. Type/unit/build/verify, smoke and both engines offline item lifecycle passed (negative net included). Next .7.
- 028 .7 horizon and Insights. Reuse summary and valued, never collapse unknown or expired amounts into unrelated totals. Gate, 23 tests, both offline dashboards and drill-down passed. Next .8.
- 029 .8 CSV and backup review, examples, clear and export guidance. 24 tests and build passed. Both engines passed backup, sample, stale tabs and portability after waiting for disclosure toggle. Next .9.
