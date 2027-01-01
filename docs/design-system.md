# Shared visual rules

[Token registry](../src/styles/tokens.css) owns exact light/dark values. Navy text on white, pale blue grouping, #163C60 primary in light mode, pale actions on dark blue. Focus uses a separate visible outline. Pair danger, success, warning, info and muted with explicit text. Future charts also require labels/patterns and textual alternatives. Do not override tokens in features. Add a semantic role, contrast test and gallery example before a new exception.

System stack with Chinese fallbacks. Body 14, hints 12, headings 16/600, secondary amounts and dialog titles 18/600, metrics 26/600. Tabular currency values with ISO codes wrap. Right align editable amounts. Label above input, help then inline error at 4px gaps. Mark optional fields explicitly. Use 12px field/list gaps and 16px card padding, 24/32px between major sections, radius 12. Avoid outer margins in dialogs.

| Role    | Minimum / icon | Type                       | Radius / horizontal inset |
| ------- | -------------- | -------------------------- | ------------------------- |
| compact | 28 / 16        | 12/600 (chrome icons only) | 8 / 6                     |
| regular | 34 / 17        | 13/600, field 14/400 ×1.25 | 8 / 8                     |
| toolbar | 40 / 20        | 13/600                     | 10 / 8                    |

Use local 24-unit line icons with 1.8 stroke. Square icon targets, 8px row gaps, larger whole-row targets when possible. Ordinary buttons, single-line inputs, selects, date fields and their picker buttons, and single-line segmented groups share the 34px outer height. Native select appearance is normalized without replacing native picker behavior. Only the first and last segment expose rounded outer corners; internal joins stay square. The selected segment's outer border uses the primary color without changing control geometry. Multiline text areas and unusually long button labels may grow; checkbox/switch glyphs and header chrome are distinct roles. Close buttons retain 28px and header toolbar buttons 40px. Editable iOS fields opt into 16px as a focus zoom precaution. Product viewport requests no user zoom and permits panning only where supported. Some browsers intentionally override this for accessibility; never intercept keyboard or gesture events globally to force compliance. Prefer natural height, wrapping, min-width zero, safe-area insets, reduced motion and forced-color system outlines. Sticky navigation uses layer 1, dialogs use the native top layer. See [dialog rules](dialog-system.md).

Settings use 14px/600 labels for language, theme and backup. Backup actions share one split row. Version, compact status and update action share a wrapping split row for narrow or translated layouts. Storage statistics describe the UTF-8 v1 data envelope in decimal KB/MB/GB, excluding caches, browser overhead and other applications on the same origin. The dialog body retains equal 14px padding on all four sides.
