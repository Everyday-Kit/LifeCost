# Shared visual rules

[Token registry](../src/styles/tokens.css) owns exact light/dark values. Navy text on white, pale blue grouping, TimeAtlas ordinary control borders (#DCE3ED light / #303D50 dark), control text, focus and selection colors; filled actions use #163C60 in both themes with matching hover/pressed and dark border. Ordinary borders are intentionally pale and do not reach 3:1 against the surrounding surface. Retain a 3:1 boundary palette under prefers-contrast: more and system colors under forced-colors; this is a documented default appearance trade-off, not a claim of WCAG non-text contrast compliance. Interactive focus uses a single 2px inset outline covering the normal 1px border, with no control geometry change. Valid controls use the focus token; reported invalid controls use danger for both border and focus. Filled primary buttons and selected segments use a contrasting focus indicator. Programmatic focus anchors such as main, dialog and error containers remain visually neutral, while keyboard controls retain visible focus. Pair danger, success, warning, info and muted with explicit text. Future charts also require labels/patterns and textual alternatives. Do not override tokens in features. Add a semantic role, contrast test and gallery example before a new exception.

System stack with Chinese fallbacks. Body 14, hints 12, headings 16/600, secondary amounts and dialog titles 18/600, metrics 26/600. Tabular currency values with catalog codes wrap. Right align editable amounts. Label above input, help then inline error at 4px gaps. Mark optional fields explicitly. Use 12px field/list gaps and 16px card padding, 24/32px between major sections, radius 12. Avoid outer margins in dialogs.

| Role    | Minimum / icon | Type                       | Radius / horizontal inset |
| ------- | -------------- | -------------------------- | ------------------------- |
| compact | 28 / 16        | 12/600 (chrome icons only) | 8 / 6                     |
| regular | 34 / 17        | 13/600, field 14/400 ×1.25 | 8 / 8                     |
| toolbar | 40 / 20        | 13/600                     | 10 / 8                    |

Use local 24-unit line icons with 1.8 stroke. Square icon targets, 8px row gaps, larger whole-row targets when possible. Ordinary buttons, single-line inputs, selects, date fields and their picker buttons, and single-line segmented groups share the 34px outer height. Use Pure Select for fixed choices and ComboBox for searchable drafts. Both share a single 34px frame with an 8px radius, field typography, a local chevron in a 28px trailing region with a single 1px divider, and the TimeAtlas 2px outer focus ring (1px offset). Popups share the anchor width, 10px radius, selected tint and checkmark, and an inset 3px active marker. Calendar controls center captions and use Year–Month in Chinese (including 年 on year labels), Month–Year in English. Values remain numeric and year ranges remain virtualized. ComboBox owns the ring on its wrapper, including danger precedence. Keep editable text selectable and the 16px iOS safeguard. A trigger may ellipsize a long caption. The option row wraps the complete label. Only the first and last segment expose rounded outer corners; internal joins stay square and have one 1px divider using the shared border token. The selected fill/border takes precedence at its adjacent joins; dividers never alter segment width or height. The selected segment's outer border uses the primary color without changing control geometry. Multiline text areas and unusually long button labels may grow; checkbox/switch glyphs and header chrome are distinct roles. Close buttons retain 28px and header toolbar buttons 40px. Editable iOS fields opt into 16px as a focus zoom precaution. Product viewport requests no user zoom and permits panning only where supported. Some browsers intentionally override this for accessibility; never intercept keyboard or gesture events globally to force compliance. Prefer natural height, wrapping, min-width zero, safe-area insets, reduced motion and forced-color system outlines. Sticky navigation uses layer 1, dialogs use the native top layer. See [dialog rules](dialog-system.md).

Control labels, legends, button text, segmented and select options, and navigation actions must not be text-selectable in either language or theme. Apply the shared user-select rule (including the WebKit prefix); never disable selection on the whole document or editable values and ordinary data. Use .control-label for non-form action section labels.

Settings use 14px/600 labels for language, theme, week start, backup and version. Backup actions share one split row. Keep Version, the copyable number, status and right-aligned 34px action in one horizontal row. When measured content exceeds the available width, use the short action then the short status while keeping full accessible names. Preserve all nine update states at 320px in both languages. Week Starts On uses Sunday and Monday segments. Storage statistics describe the UTF-8 portable data envelope in decimal KB/MB/GB, excluding caches, browser overhead and other applications on the same origin. The dialog body retains equal 14px padding on all four sides.

## Foundation UI contract

Start with the [component catalog](component-catalog.md), [CSS ownership](css-architecture.md) and dev Gallery. One implementation owns each interaction. Page code supplies data and outer layout. New roles require an explanation, both themes, translation, Gallery examples and checks. Use semantic surface, border, focus and danger roles independently even when a palette happens to match. The regular weight is 400. Selected options use 650. Geometry and motion live in tokens, including SVG strokes, the popup marker, shadows, dialog width, safe areas and reduced-motion duration. Native high contrast takes priority.

Dialog minimum header 45px, title 18px/600, 28px close, 14px on all body sides. Regular control 34px, toolbar 40px, button 13px/600, field and select 14px/400, labels 14px/600. Separate mobile edit safeguard, long text and accessibility exceptions remain in force. Compact actions are reserved for chrome. Primary, hover and pressed fills are independent of theme-adaptive link ink. Never apply text-selection restrictions to the document, user data or drafts.

## Brand and release

The single maintained mark is public/icon.svg. Round 4-unit calendar and coin strokes in #163C60 sit on transparent pixels. A dark-theme CSS outline follows only the strokes. Keep the asset transparent for the favicon, manifest and Apple touch link. The installer may supply its own background or mask. Use the mark at 32px alongside the product name. The favicon and scalable manifest entry use the same source. Build renders 192 and 512 installer fallbacks and verifies their exact bytes. Do not commit derived images.

The shell fills at least the dynamic viewport height: its main region absorbs spare space, and the footer stays in normal document flow at the bottom of short pages or after long content. Mobile dock clearance and safe areas remain intact. The header places the shared toolbar language icon immediately before Settings; it toggles English/Simplified Chinese directly and keeps the Settings preference synchronized. Follow the TimeAtlas footer at c0d7a41. Center 11px muted metadata with a divider, 12px column spacing and 4px row spacing. Use the verified project contributor account ChrisLee0 and the product name. Keep the version button mounted, reserve a status line and clear mobile navigation plus safe area. Translate status, title and accessible action. The footer requests automatic activation after a verified download. A modal opened during checking defers automatic application. Settings separates check from explicit activation. Pending writes and dirty editors guard reload. Other clients never reload automatically. No timer simulates network activity. Failures remain retryable and no update touches IndexedDB.

## Currency selectors

The Pure Select toolbar variant uses toolbar height, button typography and a
fixed two-toolbar-plus-one-gap width for 3–4 letters. Center the code in the area before the divider. The popup matches the measured
anchor width and left edge. Center short option codes independently of the
trailing checkmark. Reserve symmetric space for the checkmark. Only this
code list hides a classic scrollbar to avoid displacing the text center.
Keep scrolling, touch and keyboard selection available. Use codes on records and the toolbar,
full bilingual names in Preferences, and place the selector before language
and Settings. The stable Settings body shares the wide dialog token as its
height cap. No estimated value replaces the original in an input.
Business dates always use the read-only dateInput. Display a localized hint, return canonical civil strings. The set method is reserved for validated calendar steps. Use moneyInput.linked for optional deposits and recoveries with the same currency.

Use infoRow for label/value pairs. Its text arguments become separate flex children so adjacent strings cannot collapse into one run. Keep ordinary data selectable. Use metric-grid with stack for paired summary panels. It uses the existing group basis and wraps before narrowing a panel below its content column. Keep forecast, normalized and ownership labels visible alongside currency codes. Use the shared disclosure pattern for advanced options, filter groups and correction history.

The toolbar language action uses a 14px strong text glyph. Show EN in Chinese and 中 in English. Keep its normal toolbar appearance with no selected state.


## Rate and category presentation

Keep the compact rate action together with the provider in the shared footer. Use the version link typography and minimum target. Keep active feedback visible above the mobile dock. Use the shared status messages in Preferences. Keep technical details out of business content and retain coverage warnings.

Category lists and their manager use the same local stroke registry and theme-adaptive primary ink. Share the four cross-family categories. Distinguish recurring entertainment subscriptions from software tools and cloud infrastructure, and owned equipment from fitness services. Preserve custom wording in both languages.

## Expense editor

Keep name, category and type in a stable order above linked money, interval and billing anchor. Move existing fields after the anchor. Promote renewal, service expiry and trial status for Subscription. Promote both contract dates and refundable deposit for Contract. Show payment method and an estimate explanation for Recurring Bill. Other retains the general layout. Keep optional fields in Dates and Options and reveal required terms or populated fields moving there. Never rebuild the form, clear a linked amount or accept typed dates during a switch. Use the common Category / Type segmented choice for Insights.

Unavailable picker dates use --day-disabled with regular weight and no decoration. Selectable neighbors use --muted. Increased contrast adds a dashed boundary and forced colors use GrayText. Retain aria-disabled with guarded activation and keyboard exploration.

chart(title, points, format, target) uses plotSurface, max 128 points, gaps for unknowns, a signed axis, dots, optional observed diamond and dashed target. Use an accessible title and expandable exact text alternatives. No animation or inferred data from pixels.

eventCalendar(day, view) reuses picker grid, roving focus, month/year selectors and week preference. Only the event variant underlines marked days and includes the count in the accessible name. All visible days remain actionable. Provide selected-day text and month list.

## P2

Keep pricing optional under a disclosure following Dates and Options. Retain the simple editor order and name actions inside collapsed content explicitly. Separate preview, actuals and projected costs with text. Use compact textual ratios with units, dates and unknown indicators. Use shared wrapping rows, existing heading levels, read-only dates, linked money and standard footer groups. Show counts in a live region while selecting. Keep ordinary record values selectable. No new control sizes or feature-specific styling.
