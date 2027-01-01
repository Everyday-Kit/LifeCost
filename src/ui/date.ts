import {
  date,
  first,
  last,
  move,
  parts,
  valid,
  weekday,
} from "../domain/dates";
import { lang, formatDate, t } from "../i18n";
import { dialog } from "./dialog";
import { button, el, field, iconButton, select, textInput } from "./elements";
type Options = {
  today: string | (() => string);
  label?: string;
  value: string | null;
  min?: string;
  max?: string;
  optional?: boolean;
  disabled?: (date: string) => boolean;
  triggerOnly?: boolean;
};
export function dateInput(o: Options) {
  const a = textInput(o.value ?? ""),
    hint = el("small"),
    open = iconButton("calendar", t("pick"), picker);
  a.readOnly = !!o.triggerOnly;
  a.required = !o.optional;
  a.placeholder = "YYYY-MM-DD";
  const f = field(
    o.label ?? t("date"),
    a,
    "",
    el("div", "field", el("div", "date-row", a, open), hint),
  );
  const min = o.min ?? first,
    max = o.max ?? last;
  const allowed = (v: string) =>
    valid(v) && v >= min && v <= max && !o.disabled?.(v);
  function check(report = false) {
    const good = allowed(a.value) || (!!o.optional && !a.value);
    hint.textContent = good && a.value ? formatDate(a.value) : "";
    if (report) f.report(good ? "" : t("invalidDate"));
    return good;
  }
  a.addEventListener("input", () => check());
  a.onblur = () => check(true);
  check();
  function picker() {
    const current = typeof o.today === "string" ? o.today : o.today();
    const d = dialog({ id: "picker", title: t("pick"), trigger: open });
    let selected = allowed(a.value) ? a.value : "",
      cursor =
        selected || (current < min ? min : current > max ? max : current);
    const grid = el("div", "calendar"),
      monthNames = Object.fromEntries(
        Array.from({ length: 12 }, (_, i) => [
          i + 1,
          new Intl.DateTimeFormat(lang, {
            month: "short",
            timeZone: "UTC",
          }).format(Date.UTC(2027, i, 1)),
        ]),
      );
    const month = select(monthNames, "", () => jump()),
      year = textInput();
    year.inputMode = "numeric";
    year.maxLength = 4;
    year.onchange = jump;
    year.onkeydown = (e) => {
      if (e.key === "Enter") jump();
    };
    year.setAttribute("aria-label", t("year"));
    month.setAttribute("aria-label", t("month"));
    const prev = iconButton("prev", t("prev"), () => shift(-1, "month")),
      next = iconButton("next", t("next"), () => shift(1, "month"));
    const ok = button(t("confirm"), () => commit(selected), "primary"),
      today = button(
        t("today"),
        () => {
          cursor = selected = current;
          render(true);
        },
        "quiet",
      );
    today.disabled = !allowed(current);
    d.body.append(el("div", "calendar-nav", prev, month, year, next), grid);
    d.left.append(today);
    if (o.optional)
      d.left.append(button(t("clear"), () => commit(""), "quiet"));
    d.right.append(d.cancel, ok);
    function commit(value: string) {
      a.value = value;
      a.dispatchEvent(new Event("input", { bubbles: true }));
      check(true);
      d.done();
    }
    function jump() {
      const v = year.value + "-" + month.value.padStart(2, "0") + "-01";
      if (valid(v)) cursor = v < min ? min : v > max ? max : v;
      render();
    }
    function shift(
      n: number,
      unit: "day" | "month" | "year" = "day",
      focus = false,
    ) {
      try {
        const v = move(cursor, n, unit);
        cursor = v < min ? min : v > max ? max : v;
      } catch {
        cursor = n < 0 ? min : max;
      }
      render(focus);
    }
    function render(focus = false) {
      const [y, m] = parts(cursor),
        start = date(y, m, 1),
        weekStart = lang === "en" ? 0 : 1;
      year.value = String(y);
      month.value = String(m);
      prev.disabled = start.slice(0, 7) <= min.slice(0, 7);
      next.disabled = start.slice(0, 7) >= max.slice(0, 7);
      ok.disabled = !selected;
      grid.replaceChildren();
      for (let i = 0; i < 7; i++)
        grid.append(
          el(
            "small",
            "",
            new Intl.DateTimeFormat(lang, {
              weekday: "short",
              timeZone: "UTC",
            }).format(Date.UTC(2027, 0, 3 + weekStart + i)),
          ),
        );
      const lead = (weekday(start) + 7 - weekStart) % 7;
      for (let i = -lead; i < 42 - lead; i++) {
        let v: string;
        try {
          v = move(start, i);
        } catch {
          grid.append(el("span"));
          continue;
        }
        const b = button(
          String(parts(v)[2]),
          () => {
            if (allowed(v)) {
              cursor = selected = v;
              render(true);
            }
          },
          v === selected ? "primary" : "quiet",
        );
        b.classList.add("day");
        b.dataset.day = v;
        if (parts(v)[1] !== m) b.classList.add("outside");
        b.setAttribute("aria-label", formatDate(v));
        b.setAttribute("aria-pressed", String(v === selected));
        if (v === current) b.setAttribute("aria-current", "date");
        b.setAttribute("aria-disabled", String(!allowed(v)));
        b.tabIndex = v === cursor ? 0 : -1;
        b.onkeydown = (e) => {
          const day = (weekday(v) + 7 - weekStart) % 7,
            delta: Record<string, number> = {
              ArrowRight: 1,
              ArrowLeft: -1,
              ArrowUp: -7,
              ArrowDown: 7,
              Home: -day,
              End: 6 - day,
            };
          if (e.key in delta) shift(delta[e.key], "day", true);
          else if (e.key === "PageDown" || e.key === "PageUp")
            shift(
              e.key === "PageDown" ? 1 : -1,
              e.shiftKey ? "year" : "month",
              true,
            );
          else return;
          e.preventDefault();
        };
        grid.append(b);
      }
      if (focus) grid.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
    }
    render();
  }
  return {
    root: f.root,
    control: a,
    open,
    check,
    value: () => a.value || null,
  };
}
