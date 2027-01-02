# Architecture

Use strict TypeScript and native DOM factories. A framework could simplify a large reactive view tree but would add runtime and adapter code for the current bounded forms. Native input, radio, shared listbox and modal behavior can be exercised in real browsers. Keep draft state inside each editing session and redraw only derived views. Vite builds static /LifeCost/ assets. Node 24 strips types in pure tests. Python Playwright runs browser tests separately. No runtime packages.

app wires clock, lifecycle, routes and offline readiness. features compose ui and call data contracts. ui owns geometry and focus, i18n formats values. data owns transactions, backup owns codecs, domain imports only domain. Never persist derived values. Keep dependencies acyclic. The recurring view composes a valuation view with injected civil today and exchange cache. No account or telemetry. Only the [optional public rate adapter](fx.md) may access an external data service.

Reference: Everyday-Kit/TimeAtlas main a1b365b (Apache-2.0), AGENTS, docs/control-design-system and dialog-component, ui/date-picker, dialog-manager, event-icon, scripts/version and worker/sw. Reuse dimensions, icon conventions, modal session pattern and versioned verification concept. Independent code because dates have no timezone, drafts need history handling and builds must support shallow clones. Original LifeCost Apache license retained. Only build-time tools pinned via npm lock.

## Delivery

VERSION is YYMMDD-NNN with a monotonically increasing sequence. Vite injects it, release.mjs binds HTML, manifest and scoped worker to the same build and hashes all public assets. The tiny shell ships both dictionaries and one static module graph so an older open editor cannot request a mixed lazy chunk. Register after the first paint opportunity. Only a fully verified inventory can install. Verify cache contents before advertising readiness. Updates wait for closed clients or explicit activation. Never automatically reload another tab. Keep IndexedDB and unrelated caches untouched. First use requires network. Use npm run verify after build or moving files.

## P0 route boundaries

records.ts composes shared inputs, filters, draft protection, optimistic mutations and confirmations for both editors. Lists match and sort the entire snapshot before mounting 40 rows at a time. Dashboard event lists render in groups of 20. Aggregates use all matching source rows independent of presentation limits. domain/overview.ts uses the shared occurrence and cost functions. One valuation path reports observation dates, missing coverage, stale legs and original values. Date, theme and week preferences remain local. Domain settings and directed quotes travel in JSON. Persistence is explicitly requested through storage help and cannot guarantee survival.
