import { choosePreset } from "./presets";
import { priceFields, phasePanel } from "./phases";
import { expenseTypes, recommendType } from "../domain/expense-types";
import type { Port } from "../data/port";
import type { Exchange } from "../data/fx-cache";
import type { Preferences } from "../domain/fx";
import { draft, type Expense } from "../domain/model";
import { effective, validateSchedule, payable } from "../domain/schedule";
import { safeUrl } from "../backup/codec";
import { rates, prepaid } from "../domain/cost";
import { round, type Currency } from "../domain/money";
import { formatDate, t, type Key } from "../i18n";
import { valuation } from "./valuation";
import { choice, editorForm, recordFields, raw, optional } from "./records";
import { corrections, rules } from "./correction";
import { moneyInput } from "../ui/money";
import { dateInput } from "../ui/date";
import { el, numberInput, field, textInput, toggle } from "../ui/elements";
import { panel, infoRow, moneyDisplay, list } from "../ui/display";

const periods = {
  weekly: ["week", 1],
  monthly: ["month", 1],
  quarterly: ["month", 3],
  semiannual: ["month", 6],
  annual: ["year", 1],
  once: ["once", 1],
} as const;
const units = {
  day: "day",
  week: "week",
  month: "months",
  year: "years",
} as const;
const payment = {
  automatic: "autoDebit",
  manual: "manualPayment",
  none: "finalBill",
} as const;
export const renewalLabels = (type: Expense["type"]) =>
  type === "bill" ? payment : renewal;
const renewal = {
  automatic: "autoRenew",
  manual: "manualRenew",
  none: "none",
} as const;
export const dates = [
  "serviceStart",
  "serviceEnd",
  "contractStart",
  "contractEnd",
  "billingEnd",
] as const;
function preset(x: Expense) {
  return (
    (Object.keys(periods) as (keyof typeof periods)[]).find(
      (k) => periods[k][0] === x.unit && periods[k][1] === x.count,
    ) ?? "custom"
  );
}
export function period(x: Expense) {
  const key = preset(x);
  return key === "custom" && x.unit !== "once"
    ? x.count + " " + t(units[x.unit])
    : t(key);
}
export function ratePanel(
  x: Expense,
  fx: Preferences,
  service: Exchange,
  today: string,
  schedule = x,
) {
  const box = panel(),
    r = rates(x),
    daily = prepaid(x);
  const next = payable(schedule, today);
  box.append(
    infoRow(
      el("strong", "", t(next && next.due < today ? "overdue" : "nextDue")),
      el("strong", "", next ? formatDate(next.due) : t("noDue")),
    ),
  );
  if (x.amountMinor === null) {
    box.append(el("small", "warning", t("unknown")));
    return box;
  }
  const values: [Key, { n: bigint; d: bigint }][] = r
    ? [
        ["monthlyRate", r.monthly],
        ["yearlyRate", r.yearly],
        ["dailyRate", r.daily],
      ]
    : daily
      ? [["prepaidDaily", daily]]
      : [];
  const evaluate = valuation(fx, service, today);
  for (const [label, v] of values) {
    const row = infoRow(
      el("span", "", t(label)),
      moneyDisplay(round(v), x.currency, "numeric"),
    );
    box.append(row);
    if (fx.mode !== "original" && fx.base !== x.currency) {
      const result = evaluate(x.currency, v);
      if (!result) {
        if (label === values[0][0])
          box.append(el("small", "warning", t("noRate")));
        continue;
      }
      row.append(
        el(
          "span",
          "row",
          "≈",
          moneyDisplay(round(result.value), fx.base, "numeric"),
        ),
      );
      if (label === values.at(-1)![0]) {
        const level = Math.max(0, ...result.evidence.map((e) => e.level));
        if (level)
          box.append(
            el(
              "strong",
              level === 2 ? "danger-text" : "warning",
              t(level === 2 ? "veryOldFX" : "oldFX"),
            ),
          );
      }
    }
  }
  box.append(el("small", "", t("estimate")));
  return box;
}
export function editor(
  port: Port,
  service: Exchange,
  preferences: () => Preferences,
  trigger: HTMLElement,
  existing?: Expense,
  onSave?: () => void,
) {
  const x = existing ?? {
    ...draft(crypto.randomUUID(), port.today(), new Date().toISOString()),
    currency: port.data.fx.entry,
  };
  const fields = recordFields(port.data, x);
  const type = choice("type", expenseTypes, x.type);
  // Silent Pure Select updates do not pin a suggestion. Edits start pinned.
  let pinned = !!existing;
  const suggestion = () =>
    recommendType(fields.categoryControl.value, port.data.categories);
  if (!pinned) type.set(suggestion());
  type.control.addEventListener("lc-choice", () => {
    pinned = true;
  });
  fields.categoryControl.oninput = () => {
    if (!pinned) type.set(suggestion());
  };
  const state = choice("status", ["active", "trial"] as const, x.status);
  const money = moneyInput(
    x.currency,
    raw(x.amountMinor, x.currency),
    0n,
    port.data.fx.enabled,
    t("amount"),
    true,
  );
  const deposit = money.linked(t("deposit"), raw(x.depositMinor, x.currency));
  const interval = choice(
    "interval",
    [
      "weekly",
      "monthly",
      "quarterly",
      "semiannual",
      "annual",
      "custom",
      "once",
    ] as const,
    preset(x),
  );
  const unit = choice(
    "unit",
    ["day", "week", "month", "year"] as const,
    x.unit === "once" ? "month" : x.unit,
    units,
  );
  const count = numberInput(t("count"), "integer", 1, 10000);
  count.control.value = String(x.count);
  const anchor = dateInput({ today: port.today, value: x.anchor });
  const rule = choice("rule", rules, x.rule);
  const mode = choice(
    "renewal",
    ["automatic", "manual", "none"] as const,
    x.renewal,
    renewal,
  );
  const reminder = numberInput(
    t("reminderDays"),
    "integer",
    0,
    Number.MAX_SAFE_INTEGER,
  );
  reminder.control.value = String(x.reminderDays);
  const url = textInput(x.url);
  url.maxLength = 2048;
  const link = field(optional("manageLink"), url);
  const dateFields = {} as Record<
    (typeof dates)[number],
    ReturnType<typeof dateInput>
  >;
  for (const key of dates) {
    const peer =
      key === "serviceEnd"
        ? "serviceStart"
        : key === "contractEnd"
          ? "contractStart"
          : null;
    dateFields[key] = dateInput({
      today: port.today,
      label: t(key),
      value: x[key],
      optional: true,
      disabled: (d) => !!peer && d < (dateFields[peer].value() ?? ""),
    });
  }
  // Move existing field roots, never reconstruct money or calendar drafts.
  // Layout depends on type alone. Typing or receiving FX cannot move focus.
  const priority = list(),
    advanced = list();
  const options = el(
    "details",
    "",
    el("summary", "control-label", t("advanced")),
    advanced,
  );
  const trialHelp = el("small", "", t("trialHelp"));
  const termHelp = el("small", "", t("termHelp"));
  const billHelp = el("small", "", t("billHelp"));
  const extra = [
    ...dates.map((k) => dateFields[k].root),
    deposit.root,
    state.root,
    trialHelp,
  ];
  const promote = {
    subscription: [
      mode.root,
      dateFields.serviceEnd.root,
      state.root,
      trialHelp,
    ],
    contract: [
      dateFields.contractStart.root,
      dateFields.contractEnd.root,
      deposit.root,
      mode.root,
    ],
    bill: [mode.root, billHelp],
    other: [mode.root],
  } satisfies Record<Expense["type"], HTMLElement[]>;
  let displayed: Expense["type"] | undefined;
  function arrange() {
    const key = type.value();
    if (displayed === key) return;
    displayed = key;
    const labels = renewalLabels(key);
    mode.relabel(labels === payment ? "paymentMode" : "renewal", labels);
    const front: HTMLElement[] = promote[key];
    priority.replaceChildren(...front);
    advanced.replaceChildren(
      termHelp,
      ...extra.filter((n) => !front.includes(n)),
      reminder.root,
      link.root,
      fields.notes,
    );
    // Reveal required terms and any populated fields moved into the disclosure.
    if (
      interval.value() === "once" ||
      mode.value() === "none" ||
      (state.value() === "trial" && advanced.contains(state.root)) ||
      (deposit.control.value && advanced.contains(deposit.root)) ||
      dates.some(
        (k) => dateFields[k].value() && advanced.contains(dateFields[k].root),
      )
    )
      options.open = true;
  }
  const preview = el("div", "field"),
    schedule = corrections(x);
  const reset = toggle(t("replaceSchedule"));
  const warning = panel(
    "field",
    el("small", "warning", t("resetRules")),
    schedule,
    reset,
  );
  const { d, form, error, finish } = editorForm(
    port,
    "expense",
    existing ? "edit" : "add",
    trigger,
    read,
    onSave,
  );
  const phases = priceFields(
    port,
    x,
    anchor,
    () => money.choice.value as Currency,
    update,
  );
  preview.dataset.testid = "preview";
  preview.setAttribute("aria-live", "polite");
  function read(report: boolean): Expense | null {
    const cycle = interval.value();
    const custom = cycle === "custom",
      once = cycle === "once";
    unit.root.hidden = count.root.hidden = !custom;
    mode.root.hidden = once;
    const [u, n] = custom
      ? ([unit.value(), Number(count.control.value)] as const)
      : periods[cycle];
    const changed =
      u !== x.unit ||
      n !== x.count ||
      anchor.value() !== x.anchor ||
      rule.value() !== x.rule;
    warning.hidden = !changed || !schedule.childElementCount;
    if (warning.hidden) reset.querySelector("input")!.checked = false;
    const values = fields.read(report),
      price = money.value(report),
      dep = deposit.value(report);
    const record: Expense = {
      ...x,
      ...values,
      type: type.value(),
      unit: u,
      count: n,
      anchor: anchor.value()!,
      rule: rule.value(),
      renewal: once ? "none" : mode.value(),
      status: state.value(),
      currency: money.choice.value as Currency,
      amountMinor: price?.minor.toString() ?? null,
      depositMinor: dep ?? null,
      reminderDays: Number(reminder.control.value),
      url: url.value.trim(),
    };
    for (const key of dates) record[key] = dateFields[key].value();
    const fail = (key: Key) => {
      if (report) error.textContent = t(key);
      else preview.append(el("small", "warning", t(key)));
      return null;
    };
    if (report) {
      if ((custom && !count.check()) || !reminder.check()) return null;
      if (
        !link.report(record.url && !safeUrl(record.url) ? t("invalidLink") : "")
      )
        return null;
      if (!anchor.check(true) || !dates.every((k) => dateFields[k].check(true)))
        return null;
      if (
        !price &&
        (money.amount.value || (record.status !== "trial" && !phases.trial()))
      ) {
        if (!money.amount.value) money.report(t("invalid"));
        return fail("invalid");
      }
      if (dep === undefined) return null;
    }
    if (
      x.outstandingIndex !== undefined &&
      (changed || record.renewal !== "manual")
    )
      return fail("outstandingHelp");
    if (
      (x.changes || x.payments) &&
      (changed ||
        record.amountMinor !== x.amountMinor ||
        record.currency !== x.currency)
    )
      return fail("historyLock");
    if (!warning.hidden) {
      if (!reset.querySelector("input")!.checked) return fail("resetRules");
      record.revisions = [];
      record.overrides = [];
      record.billingDateOffsetDays = 0;
    }
    if (
      (once && (!record.serviceStart || !record.serviceEnd)) ||
      (!once && record.renewal === "none" && !record.billingEnd) ||
      (record.serviceStart &&
        record.serviceEnd &&
        record.serviceStart > record.serviceEnd) ||
      (record.contractStart &&
        record.contractEnd &&
        record.contractStart > record.contractEnd)
    ) {
      if (report) options.open = true;
      return fail("badRange");
    }
    try {
      const result = phases.read(record, report);
      validateSchedule(result);
      return result;
    } catch {
      if (phases.trial() || x.changes || phases.root.open) {
        if (report) phases.root.open = true;
        return fail("phaseConflict");
      }
      return fail("badSchedule");
    }
  }
  function update() {
    preview.replaceChildren();
    const v = read(false);
    if (v)
      preview.append(
        phasePanel(v, port.today(), period),
        ratePanel(
          effective(v, port.today()),
          preferences(),
          service,
          port.today(),
          v,
        ),
      );
  }
  if (!existing)
    form.append(
      choosePreset(port, "expenses", (p) => {
        fields.apply(p);
        pinned = true;
        type.set(p.type);
        mode.set(p.renewal);
        reminder.control.value = String(p.reminderDays);
        interval.set(preset({ ...x, ...p }));
        unit.set(p.unit === "once" ? "month" : p.unit);
        count.control.value = String(p.count);
        displayed = undefined;
        arrange();
        money.applyPreset(p.currency, raw(p.amountMinor, p.currency));
      }),
    );
  form.append(
    fields.title,
    fields.category,
    type.root,
    money.root,
    interval.root,
    count.root,
    unit.root,
    anchor.root,
    priority,
    rule.root,
    warning,
    preview,
    options,
    phases.root,
  );
  form.oninput = (event) => {
    if (
      event.target === type.control ||
      (event.target === fields.categoryControl && !pinned)
    )
      arrange();
    update();
  };
  interval.control.onchange = () => {
    if (interval.value() === "once") options.open = true;
  };

  mode.control.onchange = () => {
    if (mode.value() === "none") options.open = true;
  };
  arrange();
  for (const event of ["lc-fx", "lc-data"])
    window.addEventListener(event, update, { signal: d.signal });
  document.addEventListener("visibilitychange", update, { signal: d.signal });
  update();
  finish();
}
