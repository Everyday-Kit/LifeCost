# CSS ownership

Import `src/styles/base.css` once. Its static imports define order for both entry points. Styles stay unlayered so a later unlayered feature cannot accidentally gain global precedence over a control layer.

| Owner | Contract |
| --- | --- |
| tokens.css | Semantic values, palette, dark overrides, increased/forced contrast, editable iOS text, safe area and reduced motion. Add roles only when their meaning differs. |
| global.css | Reset, page font, neutral focus anchors, visible interactive focus, hidden and empty regions. Only [hidden] may use !important to dominate explicit display rules. |
| typography.css | Headings, metrics, amount and hint roles. |
| layout.css | Stack, field, row, split, card, panel, feedback, badges and wrapping. |
| controls.css | Shared frames, actions, icons including target-language text, field states, selection, segments, calendar and amount grids. |
| dialog.css | Native top layer, safe visual viewport, scroll ownership and header/footer geometry. |
| select.css | Pure Select, ComboBox, popup, centered toolbar code list, leading icon ink and calendar caption variant. Invalid focus takes precedence. |
| version.css | Version row, shared release and rate link styles, and footer feedback. The action reserves its longer translation without adding accessible content. |
| src/app/shell.css | App navigation, brand, reading width and mobile dock clearance. The 760px breakpoint is a media query because custom properties cannot supply media query thresholds. |
| src/gallery.css | Dev-only layout and palette swatches. Imported by gallery.ts alone. |
| src/features/ | No local control skin. Add a layout file only for unavoidable feature composition. Prefer existing row, split, field and stack. |

## Change procedure

Read the [catalog](component-catalog.md). Make a failing Gallery example. Fix the lowest shared owner. Expose a typed variant when a real semantic difference exists. Avoid IDs, selector chains dependent on page ancestry, duplicate properties and specificity escalation. Use :where for low-priority conditions. Keep theme overrides at the registry. Prefer logical properties, wrapping, intrinsic sizing and min-width zero. Native dialog, popup and focus order remain under the manager.

The architecture test checks CSS with PostCSS and TypeScript calls with the compiler API. It rejects literal sizes, colors and timings outside tokens, ID selectors, unexpected important declarations, duplicate properties in one rule, external control selectors, local custom property overrides, feature skinning, raw controls, injected HTML and direct modal calls. Exceptions are explicit. Dialog viewport, popup placement and virtual rows write measured geometry. Gallery may set only the sample color on a swatch. Percentages, grid fractions, zero, system colors, intrinsic keywords, viewport arithmetic and responsive conditions require review. App navigation and the brand own their own shell styles.

The guard does not prove equivalence of arbitrary code or resolve dynamic tag names, aliases across functions, all color syntaxes or computed cascade conflicts. For a new exception, document the owner and reason, add a narrow fixture and verify actual browser styles. Never suppress a directory just to make a test pass.

### History and calendar

The shared chart lives in src/ui/chart.ts with the SVG factory in elements.ts. Its responsive geometry and data marks belong to layout.css. Numeric viewBox units never size form controls. Calendar markers live in controls.css. Interactive event days are independent of the disabled picker palette in tokens.css. Feature code owns ordering alone.

P2 uses the shared stack, field, panel, split, row, warning and numeric roles only. Keep disclosures, history pagination and selection reset in their semantic owners. Do not introduce a separate warranty or pricing skin. Review the localized Gallery and run the CSS audit after changes.
