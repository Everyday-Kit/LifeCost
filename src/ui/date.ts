import { weekStart as getWeekStart } from "../app/preferences";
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
import { button, el, field, iconButton, textInput } from "./elements";
import { pureSelect, type Option } from "./select";
type EventView = {
  trigger: HTMLElement;
  content: HTMLElement;
  action: HTMLElement;
  render: (day: string) => Map<string, string>;
  mount?: (signal: AbortSignal, redraw: () => void) => void;
};
type Options = {
  today: string | (() => string);
  label?: string;
  value: string | null;
  min?: string;
  max?: string;
  optional?: boolean;
  disabled?: (date: string) => boolean;
};
export function dateInput(o: Options) {
  const a = textInput(o.value ?? ""),
    hint = el("small"),
    open = iconButton("calendar", t("pick"), () => picker());
  // One canonical value. Never parse a localized draft or open a software keyboard.
  a.readOnly = true;
  a.inputMode = "none";
  a.setAttribute("aria-haspopup", "dialog");
  a.onclick = () => picker(a);
  a.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      picker(a);
    }
  };
  a.required = !o.optional;
  a.placeholder = t("pick");
  const f = field(
    (o.label ?? t("date")) + (o.optional ? " · " + t("optional") : ""),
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
  function picker(trigger: HTMLElement = open, view?: EventView) {
    const current = typeof o.today === "string" ? o.today : o.today();
    const d = dialog({
      id: view ? "events" : "picker",
      title: t(view ? "calendar" : "pick"),
      trigger,
    });
    let selected = allowed(a.value) ? a.value : "",
      cursor =
        selected || (current < min ? min : current > max ? max : current);
    const grid = el("div", "calendar"),
      formatMonth = new Intl.DateTimeFormat(lang, {
        month: "short",
        timeZone: "UTC",
      }),
      months: Option[] = Array.from({ length: 12 }, (_, i) => ({
        value: String(i + 1),
        label: formatMonth.format(Date.UTC(2027, i, 1)),
      }));
    const month = pureSelect(months, "", jump),
      year = pureSelect(
        {
          start: parts(min)[0],
          end: parts(max)[0],
          suffix: lang === "zh-CN" ? "年" : "",
        },
        "",
        jump,
      );
    year.control.setAttribute("aria-label", t("year"));
    month.control.setAttribute("aria-label", t("month"));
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
    // DOM order also determines keyboard navigation; values stay numeric in both locales.
    const selectors =
      lang === "zh-CN"
        ? [year.control, month.control]
        : [month.control, year.control];
    d.body.append(el("div", "calendar-nav", prev, ...selectors, next), grid);
    d.left.append(today);
    if (o.optional)
      d.left.append(button(t("clear"), () => commit(""), "quiet"));
    if (view) {
      d.body.append(view.content);
      d.right.append(view.action, button(t("close"), d.done));
      view.mount?.(d.signal, () => render());
    } else d.right.append(d.cancel, ok);
    function commit(value: string) {
      set(value || null);
      d.done();
    }
    function jump() {
      const v =
        year.control.value + "-" + month.control.value.padStart(2, "0") + "-01";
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
      if (view) selected = cursor;
      const marks = view?.render(cursor);
      const [y, m] = parts(cursor),
        start = date(y, m, 1),
        weekStart = getWeekStart(lang);
      // Browsing changes only the cursor. A day predicate can disable
      // individual choices without making the month unreachable.
      months.forEach((option, i) => {
        const key = date(y, i + 1, 1).slice(0, 7);
        option.disabled = key < min.slice(0, 7) || key > max.slice(0, 7);
      });
      year.set(String(y));
      month.set(String(m));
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
        const mark = marks?.get(v);
        if (mark) b.classList.add("event-day");
        b.setAttribute(
          "aria-label",
          formatDate(v) + (mark ? " · " + mark : ""),
        );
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
  function set(v: string | null) {
    if (v === null ? !o.optional : !allowed(v)) throw RangeError("date");
    a.value = v ?? "";
    a.dispatchEvent(new Event("input", { bubbles: true }));
    check(true);
  }
  return {
    showEvents: (view: EventView) => picker(view.trigger, view),
    set,
    root: f.root,
    control: a,
    open,
    check,
    value: () => a.value || null,
  };
}

export function eventCalendar(day: string, view: EventView) {
  dateInput({ today: day, value: day }).showEvents(view);
}
