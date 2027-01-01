# Architecture

Use strict TypeScript and native DOM factories. A framework could simplify a large reactive view tree but would add runtime and adapter code for just one form. Native input, radio, select and modal behavior can be exercised in real browsers. Keep draft state inside each editing session and redraw only derived views. Vite builds static /LifeCost/ assets. Node 24 strips types in pure tests. Python Playwright runs browser tests separately. No runtime packages.

app wires clock, lifecycle, routes and offline readiness. features compose ui and call data contracts. ui owns geometry and focus, i18n formats values. data owns transactions, backup owns codecs, domain imports only domain. Never persist derived values. Avoid module cycles and feature-to-feature imports. Inject civil today, metadata and future explicitly dated rates. No account, remote API or telemetry.

Reference: Everyday-Kit/TimeAtlas main a1b365b (Apache-2.0), AGENTS, docs/control-design-system and dialog-component, ui/date-picker, dialog-manager, event-icon, scripts/version and worker/sw. Reuse dimensions, icon conventions, modal session pattern and versioned verification concept. Independent code because dates have no timezone, drafts need history handling and builds must support shallow clones. Original LifeCost Apache license retained. Only build-time tools pinned via npm lock.
