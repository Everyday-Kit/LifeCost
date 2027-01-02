# Controls

Factories return native nodes. Buttons default to type button. Use disabled while unavailable, aria-busy and localized loading for asynchronous work. Label square buttons by action. RadioGroup and segmented choices use fieldsets and native radio events. Segment separators are drawn by shared CSS with no geometry changes. Action labels and button text are not selectable; inputs and ordinary data remain selectable. Use .control-label for non-form control labels. Checkboxes and switches use checked. Use readonly for copyable text, static text for immutable choices. Wrap in field(label,input,help,content) to bind label, help and report(message) to a single invalid boundary. Empty report clears it. The global CSS consumes aria-invalid for both idle border and focused outline; do not add feature-specific focus rings or override the error color. Keep raw input in the mounted control. Blur or submit validates, submit focuses the first error. Form errors stay visible until addressed. Status regions announce outcomes.

NumberInput validates signed integer or decimal drafts at blur against inclusive min/max and step from min. Only for nonfinancial values. MoneyInput.value(true) returns exact minor units or null and reports invalid input. ASCII digits, dot only, no grouping, spaces, exponents or implicit rounding for typed or pasted input in either language. Empty is unknown. Zero allowed, negative only when min allows. Confirm currency changes before clearing any nonempty amount. Re-enter the new value.

DateInput takes injected today, value or null, optional inclusive min/max and disabled predicate. Canonical YYYY-MM-DD only, localized hint, read-only activation from the field or calendar button. Optional Clear commits null. Month/year jump, arrows, Home/End, Page Up/Down (Shift for years), Today and day selection preview. Confirm commits, Cancel preserves raw parent draft. Use weekStart(lang) for headings, the leading day offset and Home/End. Read the validated lc-week-start preference on open (0 Sunday or 1 Monday). Missing, invalid or unreadable values follow English Sunday and zh-CN Monday. Explicitly selecting even the active default pins it independently of language. A failed write restores the effective choice and displays feedback. This preference lives outside the backup. Month and year use Pure Select. Jumping changes the browsing cursor within inclusive civil bounds, retaining the previous selection. Disable months wholly outside the bounds. A disabled-day predicate constrains selection separately. Never adjust billing rules here.

## Selection

Use [pureSelect and comboBox](../src/ui/select.ts) with unique nonempty string values and localized labels. Option icons are local SVG keys. Adjacent equal group labels share a group. Disabled rows remain visible, skipped by navigation. Keep machine identities separate from display strings.

- Pure Select returns a button in control. Its value is the current ID or the empty string for no match. Use set(value) for silent updates including currency rollback. Only a changed user selection emits bubbling input and change events and invokes the callback. Preserve a nonempty amount and its original currency until the confirmation is accepted.
- ComboBox returns root, input, set and value. Bind field(label,input,help,root). The native input holds draft text. Read committed values from value() or the change callback. Use null for empty, {preset: id} for a choice, {custom: text} for free input. Programmatic set is silent. Filtering uses case-insensitive substring matching. Enter selects the active row or resolves the draft. Tab and blur resolve text. A single enabled exact label selects its preset. Ambiguous and unmatched text stays custom when allowed, otherwise the previous selection returns. Explicit row selection disambiguates duplicates. Composition suppresses filtering and commitment until completion. Escape cancels pending text.
- Use native disabled and field.report(message). Clear errors through report() or a new input. Wrap label-less triggers with a localized aria-label. Arrows navigate, Home/End jump and Enter chooses. Pure Select supports prefix typing and Space. ComboBox retains native editing shortcuts. Tab moves on. Both expose combobox, listbox, expanded, active descendant and selection state.
- Numeric ranges are inclusive. Generate fixed-height rows only for the viewport, overscan and active descendant. Expose absolute position and total size. Keep variable-height ordinary choices separate from this optimization. See [popup lifecycle](dialog-system.md).

## Display and sample
moneyDisplay and metric consume rounded minor units with catalog codes. badge maps status to localized text and tone. countdown consumes civil day differences. The recurring row uses shared card and split layout. Charts, filters and specialized item cards are deferred until their first business use. Data ports bind the editing session to the revision it read. The sample never rewrites complex schedules imported from another client. Unsupported records remain in storage and exports.

## Currency controls

The toolbar uses Pure Select with silent replacement of options. Keep the
same trigger mounted across route and preference updates. A display change
only changes fx.base. Enabled codes, entry defaults and record amounts are
independent. Use the common segmented radio group for Settings sections
and cost display. Manage currencies in a child dialog with search over
codes and both names. Preserve selection until Save, protect the two defaults
and keep the existing code in an edit form. Manual observations use the
shared picker. Both types of draft participate in dirty guards.
