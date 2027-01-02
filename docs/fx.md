# Payment currencies and optional reference rates

Audit date 2027-01-02. The [frozen catalog](../src/domain/catalog.ts) defines scaleVersion 1. Recheck the following inputs and effective amendments before each catalog change. Never expand the asset allowlist automatically.

## Eligibility and precision

[SIX maintenance authority](https://www.six-group.com/en/products-services/financial-information/market-reference-data/data-standards.html) provides the public code lists. Compare **unique alphabetic codes**, ignoring country repeats and blank entries. Keep current membership separate from quote coverage.

- [List One XML](https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml), published 2026-09-17, has 178 codes. Subtract 10 fund entries (XAD BOV CLF COU MXV CHE CHW USN UYI UYW) and 13 N.A. entries (XDR XUA XSU XBA XBB XBC XBD XTS XXX XAU XAG XPD XPT). The 155 remaining codes are in the fiat table, including VED and VES as distinct designations. ISO membership does not promise local merchant acceptance. Use CcyMnrUnts, including 2 for HUF, MGA and MRU where provider subunit counts are 1, 1 and 5 respectively. The four-place unit tests use synthetic metadata. No four-place fund is eligible.
- [List Three XML](https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-three.xml), published 2026-01-01, has 137 codes. Eight also occur on List One. Of 129 historical-only codes, exclude BEC BEL CHC CSJ ECV ESA ESB LUC LUL USS XEU XFO XFU XRE ZAL (special, parallel and accounting designations). The remaining 114 are restricted to original record editing, restore, export and manual source use. ANG left in March 2025, BGN in January 2026. Never substitute XCG or EUR. List Three provides withdrawal dates without minor units. For archive-only codes v1 **application scale** is 2 except ADP BYR ESP ITL MGF TJR TRL at 0, aligned with available historical provider decimal metadata. This does not certify every historical era or nondecimal subunit. Only accept the versioned LifeCost representation. Never infer an external legacy scale.
- [Frankfurter active](https://api.frankfurter.dev/v2/currencies) returned 200 entries (161 currency, 35 crypto, 4 metal). [All](https://api.frankfurter.dev/v2/currencies?scope=all) returned 258 (219 currency, 35 crypto, 4 metal). Of the 58 archived codes, 57 also occur on List Three. XCU is outside ISO. Provider-active ANG stays archive-only. CMD and XDR are accounting units. Exclude all metals and 27 unapproved cryptoassets including any future additions. The live [USD batch](https://api.frankfurter.dev/v2/rates?base=USD) contained 200 rows, including USD identity. Of 167 selectable codes, 154 ISO + 4 regional + 8 payment assets had coverage. VED lacked a quote. Use 165 actual nonidentity legs plus exact USD identity. No VES substitution.
- Audit [expanded sources](https://api.frankfurter.dev/v2/rates?base=USD&quotes=BTC,ETH,LTC,SOL,BCH,XRP,USDT,USDC,CNH,GGP,IMP,JEP&expand=providers) and [provider keys](https://api.frankfurter.dev/v2/providers) only during maintenance. CM is Coin Metrics, ESTV is the Swiss Federal Tax Administration and JVCEA is the Japan Virtual and Crypto assets Exchange Association. The three pound codes returned no constituent rows. Do not claim direct independent market observations or assume parity. CNH returned ten constituents. Reference start dates below are series coverage, not network launch or legal-tender dates. The regional precision comes from a subunit ratio of 100. All eight approved application scales agreed with the provider metadata. Precision is a payment-entry policy, independent of token networks.

| Code | Scale | Series start | USD row date | Expanded keys |
| --- | ---: | --- | --- | --- |
| CNH | 2 | 2011-03-09 | 2027-01-01 | BB BCBO BCRA BI BM BSH CBS CBSL CBUAE NBC |
| GGP | 2 | 1949-12-21 | 2027-01-02 | none shown |
| IMP | 2 | 1949-12-21 | 2027-01-02 | none shown |
| JEP | 2 | 1949-12-21 | 2027-01-02 | none shown |
| USDT | 6 | 2014-10-06 | 2027-01-01 | CM |
| USDC | 6 | 2018-09-28 | 2027-01-01 | CM |
| BTC | 8 | 2010-07-18 | 2027-01-01 | CM ESTV JVCEA |
| ETH | 18 | 2015-08-08 | 2027-01-01 | CM ESTV JVCEA |
| LTC | 8 | 2013-04-01 | 2027-01-01 | CM ESTV JVCEA |
| SOL | 9 | 2020-04-10 | 2027-01-01 | CM JVCEA |
| XRP | 6 | 2014-08-15 | 2027-01-01 | CM ESTV JVCEA |
| BCH | 8 | 2017-08-01 | 2027-01-01 | CM ESTV JVCEA |

Provider archive at audit time, for comparison against the explicit retired table

ADP AFA ATS AZM BEF BGL BGN BRR BYB BYR CSD CUC CYP DEM ECS EEK ESP FIM FRF GHC GRD HRK IEP ITL LTL LUF LVL MGF MRO MTL MZM NLG PLZ PTE ROL RUR SDD SIT SKK SLL SRG STD TJR TMM TRL UAK VEB VEF XCU XEU YUM YUN ZMK ZRN ZWD ZWL ZWN ZWR

## Terms and privacy

[Frankfurter FAQ](https://frankfurter.dev/) permits caching and commercial use of its blended calculations, with attribution appreciated. [License and provider terms](https://frankfurter.dev/license/) distinguish MIT software from underlying provider data and disclaim guarantees. Display the source and date. Do not redistribute raw provider series, seed snapshots, ISO publications or translation datasets. Ship only payment identifiers and application precision facts checked against the free SIX lists, locally authored overrides and browser-provided Intl.DisplayNames. No provider feed in backups, source control or asset caches. Never infer a blanket data license from free access. Consult current rights before adding any redistribution.

[AGENTS](../AGENTS.md) restricts latest-rate networking to an optional fixed batch. No identifiers, amounts, filters, cookies or referrer. Ordinary network metadata including IP and Origin remains visible. No SLA or closed-app timer. Use locally available rates on first display, update independently of application assets. If the cache is missing, loading or unavailable, preserve all original values. Users may explicitly refresh once with automatic access off. Disable aborts automatic requests. Network errors do not block local edits.

## Rate contract

Let Q(c) be units of c per USD. Q(USD) = 1. For a source minor-unit fraction M, target minor units = M × Q(target) / Q(source) × 10^targetScale / 10^sourceScale. Identical currencies bypass rates. A valid direct manual major-unit ratio replaces the quotient for that direction only until reset. A changed manual date or rate requires editing the existing pair. No implicit inverse, triangulation through manual entries, crypto peg or redenomination. Only cross observations from the single validated USD cache. Retained legs may have different observation dates. Report their range and stale codes. With no applicable pair, keep the row in original currency and name the excluded group beside the partial subtotal. Show no estimated amount when coverage is empty.

Group unrounded rational monthly rates first. Sum estimated fractions before rounding ties away from zero, so rounded rows can differ from a rounded total. Display original amounts even for tiny nonzero payments. Never treat current valuations as booked cash, settled FX, historic prices or combined holding costs. Those concerns stay in their own business milestones.

Provider dates are validated against UTC. Age uses the later UTC/local civil date conservatively. Manual observations follow local civil dates. A backward date change suspends a future manual observation until its date. Fiat warns after 7 days and strongly after 30. Either crypto leg moves both thresholds to 1 and 7 civil days inclusive. Date-only observations cannot certify intraday freshness. A fetch timestamp never resets age.

## Persistence and resilience

USD batch only, anonymous GET, 10 s cancellation, 96 KiB decoded byte limit, 512 rows maximum. Preserve decimal tokens before JSON numeric conversion. Validate positive finite scale-bounded values, unique codes, date and anchor. Reject malformed batches atomically. Skip unsupported instruments and older observations. Retain unchanged evidence on absent legs. Never report an entirely unusable payload as successful.

IndexedDB lifecost-fx v1 store rates holds latest plus the last 30 distinct UTC fetch days, replacing the same day's earlier snapshot. Each snapshot identifies version, provider, anchor, received count, lastAttemptAt, fetchedAt, failures and per-code decimal, observation date and fetch time. One measured normalized payload was 11,578 bytes, about 351 KiB for 31 copies before browser overhead. One readwrite transaction reserves a slot across tabs. After the request, compare the reservation and publish latest plus rolling history atomically. Notify other tabs without data. Automatic checks follow first render, return to foreground and reconnect. Minimum 24 h since success, failure delay 15 minutes doubling up to 6 hours, minimum 60 seconds between user requests. Unavailable storage, timeout, 429, 5xx and offline leave records and verified prior quotes intact. Never reset a domain database to repair cache state.

## Display and quick refresh

The footer names the public batch provider and shows the earliest through latest observation across **all retained nonidentity quotes**. Equal endpoints collapse to one date. This range excludes manual overrides. Preferences lists the individual enabled quotes, manual pairs and their dates. Last Fetch is the separate API receipt timestamp. A successful batch may leave every observation date unchanged.

The date or initial no-rates label calls the same manual refresh as Preferences. Keep the request opt-in, the 60-second reservation, the existing timeout and failure backoff. A pending request disables duplicate clicks. Both views use the same localized service feedback. On failure preserve the previous range and allow retry. A cache read or an offline indication does not prove a new request succeeded.

Business totals, rows, detail dialogs and editor previews keep the original currency accessible and estimates marked ≈. Show missing coverage, excluded currencies and severity of stale evidence at the amount or subtotal. Keep provider, quote dates and fetch details in the footer and Preferences only. Update amounts in place without navigating or closing drafts, expanded sections or paged lists.

### Historical audit · 2027-01-02
[API and FAQ](https://frankfurter.dev/) document date and base, anonymous throttling without a guaranteed quota or SLA, local caching and use of blended calculations. [Terms](https://frankfurter.dev/license/) distinguish software from provider rights. Keep only normalized blended batches locally. Never ship a feed. Public GET with Pages Origin returned 200 and wildcard ACAO. Feb 23 and 25 2024 returned 199 rows each, missing VED, XCG and ZWG among selectable codes. Sunday included Feb 23–25 legs. Dec 31 2026 returned 200 rows with Dec 30–31 legs, missing VED. All eight crypto codes were present in those samples. No general availability assumption. Only the endpoint approved in AGENTS is permitted. Credentials, referrer, redirects and automatic history discovery are prohibited.

A payment, purchase or cost entry can store settlement and a directed manual rate for its own day. Use settlement matching the base, then identity or that dated override, then the requested day's USD batch. Never retranslate a third-currency settlement. Require matching zero and equal same-code values. Current valuations remain estimates. No auto requests. A confirmed one-shot request reserves a cross-tab slot for 60 seconds, times out in 10 seconds and checks 96 KiB and 512 rows. Closing preferences or canceling stops work. Cache 30 distinct requested dates in lifecost-history, showing the oldest before eviction. Do not overwrite a cached date in place. A later observation cannot fill an earlier day. Cache loss can change coverage. Settlements, dated manual entries and individually pinned blended legs travel in backups. Pinning captures the exact leg evidence in the open editor. Remove a pin explicitly before changing the transaction date or code. A saved matching pin takes precedence over the disposable cache. No daily batch or provider-specific raw data is portable. Reopening a record after fetching a previously missing day applies the newly available reference.

## P2 comparisons

A price-only change retains its own currency and canonical minor string. Never subtract monthly equivalents across codes. Usage divides each unrounded signed net by the same positive recorded denominator before calling the selected valuation. With any missing leg show original component costs and missing codes, withholding the combined rate. Preserve stale flags and the separate P1 historical and settlement evidence. Do not send usage dates, terms, providers, template fields or records over the network. There is no new endpoint or rate cache.
