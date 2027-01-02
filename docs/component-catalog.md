# LifeCost component catalog

Import named factories from the listed modules under `src/ui/`. Pass localized text and bind data through callbacks. Use the native element's `disabled` property and preserve the node while editing. Check [interaction contracts](component-contracts.md), [dialog lifecycle](dialog-system.md) and [visual rules](design-system.md) before adding a variant.

## Controls and inputs

| Module | Factory and example | Contract and limits |
| --- | --- | --- |
| elements.ts | `button(t("save"), save, "primary", "add")` | Secondary by default. Primary, danger, quiet, quiet compact and primary toolbar variants. Optional local glyph. Reserve pure-select, rate-link and version-link for their owners. Use disabled and aria-busy for pending work. |
| elements.ts | `iconButton("settings", t("settings"), open, "toolbar")` | Square action with title and accessible name. Regular, compact, compact quiet or toolbar. Use compact for chrome only. |
| elements.ts | `icon("calendar")` | Decorative SVG from the typed local path registry. Put the accessible name on the action. Brand artwork lives separately in public/icon.svg. |
| elements.ts | `submitButton(form,t("save"))` | External primary submit for an identified form. Put it in the dialog right group and handle submission once on the form. |
| elements.ts | `field(t("name"), textInput(value), help)` | Append root. Optional fourth argument wraps complex content around the labeled input. report(message) marks invalid, report() clears. Preserve editable raw values and focus the first error. |
| elements.ts | `textInput()`, `textArea(notes)`, `searchInput()` | Text and multiline return native controls. Search includes label and clear action. Use readOnly for copyable immutable text. |
| elements.ts | `fileInput(t("importData"), ".json")` | Append trigger and input. Native chooser only. Feature validates size, encoding and schema and resets input after reading. |
| elements.ts | `numberInput(t("year"), "integer", 1000, 9999)` | Integer or decimal. Inclusive limits and step from min (default 1). check() validates. Never use for money. |
| money.ts | `moneyInput("CNY","19.90",0n)` | root, amount, choice and value(report). Exact ISO minor units or null. Optional minimum, currency change confirmation and explicit reentry. |
| select.ts | `pureSelect(options,id,onChange,"overview")` | Return control and silent set. Option value and label, optional icon, disabled and group. Optional leading icon. For fixed choices including virtual ranges such as {start:1000,end:9999}. |
| select.ts | `comboBox({items,leading:"edit",arrow:true,custom:true,change})` | Label input with root as field content. set and value use preset ID, custom text or null. Honor composition, duplicate labels and cancellation. |
| popup.ts | `popup(anchor,owner,closed,onLayout)` | Internal listbox placement and cleanup for both selects. No extra modal history. Only fixed-height ranges use virtualization. |
| elements.ts | `toggle(t("confirm"),true)`, `toggle(t("dark"),false,true)` | Labeled native checkbox. Third flag gives switch semantics. Listen for change and read checked. |
| elements.ts | `radios(t("theme"),labels("light","dark"),theme,setTheme)` | Native exclusive group with segments by default. Fifth argument false gives radio rows. Sixth true also reports a repeated click to pin defaults. Use group(label,...children) for a fieldset. |
| date.ts | `dateInput({today,value:null,optional:true})` | Civil dates. Inject today or a getter. Optional label, min, max, disabled(day). Picker-only, including keyboard activation. Use root, control, open button, check(report), value(). Confirm commits and Cancel preserves the draft. |

## Dialogs and display

| Module | Example | Ownership |
| --- | --- | --- |
| dialog.ts | `dialog({id:"editor",title,trigger,dirty,wide:false})` | Optional onClose. Append content to body and actions to left/right. Use cancel, done(), pending(boolean), setTitle(title) and signal. Manager owns stack, Escape, focus, history and scroll. |
| dialog.ts | `confirmDialog(title,message,accept,t("discard"),trigger)` | Last two optional. Acceptance runs after dismissal. Do not use browser confirm. |
| display.ts | `card("article",...nodes)`, `panel("field",...nodes)` | Use section for explanatory cards, article for a record. Soft panel accepts field or stack density. |
| display.ts | `list(...rows)`, `infoRow(label,value)` | Stacked blocks and wrapping split rows. Use native lists for ordered or semantic lists. |
| display.ts | `notice("status",text)`, `notice("alert")`, `badge("active")` | Live feedback, focusable errors and localized state tones. Keep meaningful text with color. |
| display.ts | `moneyDisplay(minor,"JPY")`, `metric("monthlyRate",minor,"JPY")` | Supply already rounded bigint minor units. Use numeric, amount or metric type. countdown takes a civil-day difference. |
| elements.ts | `state("error",t("blocked"),retry)` | loading, empty or error. Optional text or content nodes and retry callback. No invented progress. |
| version.ts | `versionRow(()=>void check(),d.signal)`, `pageFooter(service)` | Append root. One footer per page. Refresh localized text via update. Both consume src/offline. The footer also uses the app exchange instance and fx-status.ts for observed dates and feedback. Only fixture views inject example states. |
| elements.ts | `el("div","row",...nodes)` | Native layout primitive, safe text insertion. Never use as a shortcut to duplicate a control. |

## Composition example

```ts
const selection = pureSelect(options, initial, onChange, "items");
const category = field(t("category"), selection.control);
const d = dialog({ id: "example", title: t("edit"), trigger });
d.body.append(category.root);
d.right.append(d.cancel, button(t("confirm"), d.done, "primary"));
```

Use a local draft for changes that need cancellation. See gallery.ts for grouped options, disabled states, long labels, nested dialogs, version statuses and validation. Gallery is development-only.

## Currency and segmented preferences

Pass `"toolbar"` as Pure Select argument five for compact code selectors.
Use `replace(options, value)` to synchronize membership without replacing
the focused trigger. No command rows. Manage codes in Preferences. Pass
enabled codes to moneyInput argument four. The current record code is
retained, even when disabled. Date input accepts click, Space or Enter.
Use dialog.stable for tabbed preferences, with a single scrolling body.
Use money.linked(label, raw) for an optional same-code amount. value(true) returns a minor string, null for empty or undefined for invalid. A confirmed currency change clears all linked drafts.

Use `languageToggle(action)` for a square target-language toolbar action. Mount control once and call update after preference changes. The text glyph is decorative and the native button provides the localized target name and keyboard handling.


The toolbar variant is for 3–4 letter codes without leading glyphs. List width equals trigger width. The checkmark is outside the text flow. Use categoryOptions with a record scope and retained IDs for record selectors. Keep the manager on the shared Pure Select and icon registry.

The shared field binding exposes caption, the associated label node. Use it to update labels even before attachment. The record choice helper relabels the same Pure Select using replace and preserves its value. For category recommendations call set silently and reserve the input event for the user's change. Move dateInput and linked money roots with their validation and draft state.

Unavailable picker dates use --day-disabled with regular weight and no decoration. Selectable neighbors use --muted. Increased contrast adds a dashed boundary and forced colors use GrayText. Retain aria-disabled with guarded activation and keyboard exploration.

chart(title, points, format, target) uses plotSurface, max 128 points, gaps for unknowns, a signed axis, dots, optional observed diamond and dashed target. Use an accessible title and expandable exact text alternatives. No animation or inferred data from pixels.

eventCalendar(day, view) reuses picker grid, roving focus, month/year selectors and week preference. Only the event variant underlines marked days and includes the count in the accessible name. All visible days remain actionable. Provide selected-day text and month list.

## P2 compositions

Use choice and dateInput for phase boundaries, moneyInput for each price and numberInput for bounded durations and observations. moneyInput.applyPreset(code, raw) is reserved for explicitly confirmed replacement with a validated, enabled code. It clears linked drafts and emits input. Pure Select emits lc-choice on a committed option even for re-selection. Silent set never emits it. Ordinary input/change remain change-only. The expense editor uses this distinction for type pinning.

Reuse editorForm for warranties and observations, paged for history, toggle for selection, dialog for review and confirmDialog for deletion. Reuse the existing calendar, chart alternatives and shared rows for additional metrics. The Gallery includes phase, warranty, selection and crypto examples.
