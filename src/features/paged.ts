import { t } from "../i18n";
import { list } from "../ui/display";
import { button } from "../ui/elements";
// Keep the event count complete while bounding DOM cost for daily schedules.
export function paged<T>(rows: T[], render: (row: T) => HTMLElement) {
  const root = list();
  let offset = 0;
  const more = button(t("more"), append);
  function append() {
    more.remove();
    for (const row of rows.slice(offset, offset + 20)) root.append(render(row));
    offset += 20;
    if (offset < rows.length) root.append(more);
  }
  append();
  return root;
}
