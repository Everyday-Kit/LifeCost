# LifeCost development contract
- Read this file, TODO.md, the requested plan, current PROGRESS file, relevant docs and latest main before changes. Preserve unrelated work. Keep incremental commits and a recovery log of decisions, tests, blockers and next step. Never force push. Owner design review gates further product work.
- Look in src/ui, styles, domain and i18n first. Reuse tokens and controls. No per-feature chrome, new sizes, parallel money, date or dialog logic. Control labels, button text, segmented options and other action chrome must not be text-selectable; preserve selection and copying of editable field values and ordinary data. Segmented controls have a single shared border, 1px internal dividers, square joins and rounded outer ends. Follow docs/design-system.md. Review shared changes in gallery first. English headings, actions, short labels and options use Title Case where natural. Explanations use sentence case. Provide Simplified Chinese alongside English through checked keys. No scattered copy.
- Strict TypeScript, meaningful units and identifiers, explicit failure states. Keep domain pure, inject today, use exact amounts and civil dates. Explain important intent, constraints, units, accuracy, sources, side effects, edge cases and tradeoffs in short English comments near decisions. Update tests/docs with behavior. Avoid obvious or stale narration.
- Keep private data local. Validate imports and writes, never reset on failure, never log drafts. Review license, transfer size, offline impact and alternatives before adding dependencies. No external runtime services, fonts or logo requests.
- Follow docs/testing-strategy.md. Focus checks per stage. For releases increment VERSION on application changes, run fast gate, check inventory and deployment when applicable. Docs alone keep version. Run full gate for foundation acceptance, report actual limits. Never mask regressions with budget increases or weaker assertions.
- Main pushes that change only root Markdown, `docs/**`, or the root `LICENSE` skip automatic builds and publishing. Keep production inputs out of those paths; `public/**` (including Markdown/license assets) remains build-relevant. Mixed code/docs changes still trigger quick publishing. Pull requests retain checks; manual workflow dispatch can force a release. Keep the push filter and stale-build guard exclusions in sync. Do not change VERSION for documentation-only work.

## Mandatory UI policy

1. Before building any feature, read [the catalog](docs/component-catalog.md) and [the design system](docs/design-system.md). Check Gallery and [CSS ownership](docs/css-architecture.md).
2. Reuse every existing control that meets the requirement. Never reimplement it in a feature.
3. Features own content and external arrangement. Shared controls exclusively own color, font family, size, weight, height, radius, border, shadow and interaction states.
4. Use semantic design tokens. Document justified exceptions at the owning layer and add a focused check. No arbitrary hardcoded design values.
5. Extend a shared variant, size or layout first. Add a component only when the existing contract cannot support the requirement.
6. Each new shared control requires catalog, design system, Gallery and test updates in the same change.
7. Fix generic defects in their shared implementation. Page-specific CSS patches are forbidden.
8. Disable selection for labels, buttons and action text including options. Ordinary data and editable content must remain selectable.
9. Review both languages and themes, contrast preferences, narrow widths, keyboard, touch and IME behavior for every control.
10. Use the shared dialog manager for all modals including confirmations. Keep lifecycle listeners tied to its signal.
11. Centralize all visible copy in i18n. Use English Title Case for headings, actions and short labels, sentence case for explanatory prose. Translate accessible names too.
12. Explain non-obvious intent, constraints, edge cases and tradeoffs in concise English comments.
13. Preserve global consistency across features. Resolve exceptions at design-system level before use.
14. Never raise budgets, weaken assertions or bypass security gates to obtain a green build. Run the architecture tests and applicable release gates in [the testing strategy](docs/testing-strategy.md).

## Optional public reference data

The latest-rate exception to the external-service rule is an **opt-in** HTTPS GET to
`https://api.frankfurter.dev/v2/rates?base=USD` for public blended reference rates.
An explicit one-shot refresh is also allowed. Default off. Stop pending work on
opt-out, never infer consent from a backup, and never request on a base change.
No credentials, referrer, redirects, identifiers, record-derived parameters,
telemetry, third-party assets or fallback providers. Local operation, manual rates,
original amounts and portable restore must work without this service.
Keep FX data separate from SW and domain records. Review availability, CORS,
terms, provenance, precision, byte/time limits and offline failure behavior
before changing the integration. See the approved P1 historical exception below. Other endpoints require explicit approval.

## Product invariants

- Business dates, including rates, always use dateInput and the shared dialog calendar. Do not enable keyboard entry, paste or native date controls. Keep canonical values and derive localized display. Use civil arithmetic for correction steps only.
- Use the existing catalog, exact money functions, linked amount drafts and valuation service across routes. Preserve original codes, scales, inactive codes, directed manual rates and explicit missing coverage. Never value deposits as costs. Keep renewable, prepaid, scheduled and ownership measures separate.
- Use stable occurrence ordinals for corrections and manual reminders. Do not infer settlement, access changes or cancellation. Review any attempt to discard corrections explicitly. Protect imported fields even if no editor exists for them.
- Use a captured Port and one validated, revision-checked transaction per save. Preserve drafts on failure. Never send records to a provider, infer consent on import or expose private values in logs or URLs. Include existing and future schema fixtures and offline route upgrades in product acceptance.

## Shell, rate evidence and category upgrades

- Maintain one transparent public/icon.svg. Keep the navy artwork, generated installer checks and dark outline. Do not commit derived PNGs or mark the edge-reaching artwork maskable.
- Use the fixed code-only toolbar Pure Select, then the target-language action, then Settings. Match the listbox to the anchor. Measure both the selected and unselected text centers. Preserve focus, button dimensions and one-row placement at 320px.
- Restrict rate provider, observation dates and fetch metadata to footer and rate preferences. Keep precise originals, approximation, exclusions, stale warnings and missing coverage in business views. Use the one exchange service and bind updates to mounted views. Never reload to refresh rates.
- Keep category IDs, original names and references stable. Filter by record family and retain historical selections. An authoritative category snapshot must survive deletion, migration, backup and offline reload. Only extend eligible legacy files within the existing byte and count limits. Never seed defaults during merge.

## Expense purpose and nature

Use the shared expenseTypes, recommendType and legacyType boundary. Categories describe purpose and can be customized. Type controls field priority and independent grouping. Never infer it on edit, restore or background changes. Only suggest by stable ID in a new draft until a user changes Type. Keep all calendar, money, linked deposit and correction controls alive when rearranging fields. Use the same eligible commitments and precise aggregation for each partition. A bill is a plan and implies no payment or constant price.

### Approved P1 historical exception
Only an explicit Preferences action may additionally request https://api.frankfurter.dev/v2/rates?base=USD&date=YYYY-MM-DD for one manually chosen civil day. Disclose timing sensitivity, IP and Origin before requesting. Never prefill from records or send pairs, ranges, financial fields or identifiers. Same strict transport, limits and cancellation as latest. No automatic backfill. No provider-specific feed redistribution. Use a separate local history cache. Never replace missing historical rates with current rates.

### P1 persistence and reporting
Keep payment and item history inside the validated parent. Never renumber an occurrence, infer a payment, sum across currencies, mix a forecast with paid cash, or use a current price for missing history. Preserve the 2 MiB core, 2,500 parents, 10,000 historical rows and 6 MiB extended JSON limits. Require a reviewed capacity study for changes. Keep calculations exact until display. Only the selected blended legs may travel with an explicitly pinned transaction. Keep chart, calendar and money input implementations shared. Release checks count all JavaScript chunks and verify the version and hash of each. Run the P1 tests in docs/testing-strategy.md.

### P2 lifecycle and local data

- Keep one ordinal schedule. Price-only changes preserve calendar origins, offsets and resolved evidence. Distinguish non-billable access, explicit zero and unknown prices. A scheduled expiry or reminder never creates cash.
- Keep warranty and usage children with the item. Calendar IDs must survive date and language changes. Never treat absence as non-use, mix modes, rank incomplete valuations or silently change coverage.
- Only allowlisted fields travel into presets. Explicit type selection, including re-selection and applying a preset, pins the draft. Reassign preset references atomically on category deletion. Require a captured revision, reviewed visible IDs and one transaction for a bulk action.
- Enforce [v7 limits](docs/data-schema.md), including the separate 80,000 usage ceiling under the existing 6 MiB total. Reject incompatible fields and preserve old bytes on any failure. JSON is the sole restore format. No photos, attachments, media storage or ZIP. P3 needs a separate decision. Run the P2 gates in [testing](docs/testing-strategy.md).
