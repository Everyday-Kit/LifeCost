import type { Expense, Change } from "../domain/model";
import { boundary, withOffers } from "../domain/phases";
import { move, diff } from "../domain/dates";
import { occurrence, terms, trialEnd, phased } from "../domain/schedule";
import { rates } from "../domain/cost";
import { round, type Currency } from "../domain/money";
import { t, formatMoney, formatDate } from "../i18n";
import { button, el, numberInput } from "../ui/elements";
import { list, panel, infoRow } from "../ui/display";
import { moneyInput } from "../ui/money";
import { dateInput } from "../ui/date";
import { choice, raw } from "./records";
import type { Port } from "../data/port";

export function priceFields(
  port: Port,
  x: Expense,
  anchor: ReturnType<typeof dateInput>,
  currency: () => Currency,
  update: () => void,
) {
  const body = list(),
    trial = list(),
    stages = list(),
    root = el("details", "", el("summary", "control-label", t("phases")), body);
  const start = dateInput({
    today: port.today,
    value: x.freeFrom ?? x.serviceStart ?? port.today(),
    label: t("freeFrom"),
  });
  const length = numberInput(t("trialDays"), "integer", 1, 10000);
  length.control.value = x.freeFrom
    ? String(diff(x.freeFrom, occurrence(x, 0)!.due))
    : "7";
  const trialAction = button(t("addTrial"), () => {
    mount(!trial.childElementCount);
    update();
  });
  function mount(active: boolean) {
    trialAction.textContent = active
      ? t("remove") + " · " + t("freeTrial")
      : t("addTrial");
    trialAction.setAttribute("aria-label", trialAction.textContent);
    trial.replaceChildren();
    if (active)
      trial.append(
        start.root,
        length.root,
        button(t("setCharge"), () => {
          if (!length.check()) return;
          try {
            anchor.set(move(start.value()!, Number(length.control.value)));
          } catch {
            length.report(t("badRange"));
          }
        }),
      );
  }
  mount(!!x.freeFrom);
  const old = x.changes ?? [],
    base = old.findLastIndex((c) => !c.offer),
    origin = old[base]?.index ?? 0;
  const rows: ReturnType<typeof row>[] = [];
  function row(c?: Change, previous = 0) {
    const kind = choice(
      "durationBy",
      ["cycles", "day", "byDate"] as const,
      "cycles",
    );
    const size = numberInput(t("phaseLength"), "integer", 1, 10000);
    size.control.value = String(c ? c.index - previous : 1);
    const date = dateInput({
      today: port.today,
      value: c?.anchor ?? anchor.value(),
      label: t("byDate"),
    });
    date.root.hidden = true;
    kind.control.oninput = () => {
      size.root.hidden = kind.value() === "byDate";
      date.root.hidden = !size.root.hidden;
    };
    const code = c?.currency ?? currency();
    const price = moneyInput(
      code,
      raw(c?.amountMinor ?? null, code),
      0n,
      port.data.fx.enabled,
      t("nextPrice"),
      true,
    );
    const block = panel(
      "field",
      kind.root,
      size.root,
      date.root,
      price.root,
      button(
        t("remove"),
        () => {
          const i = rows.findIndex((v) => v.block === block);
          rows.splice(i, 1);
          block.remove();
          update();
        },
        "danger",
      ),
    );
    stages.append(block);
    return {
      block,
      read(record: Expense, index: number, report: boolean) {
        const value = price.value(report),
          unit = kind.value();
        if (
          (!value && price.amount.value) ||
          (unit !== "byDate" && report && !size.check())
        )
          throw RangeError("price");
        if (unit === "byDate" && !date.check(report)) throw RangeError("date");
        return {
          index: boundary(
            record,
            index,
            unit === "byDate"
              ? { unit, date: date.value()! }
              : { unit, length: Number(size.control.value) },
          ),
          price: {
            currency: price.choice.value as Currency,
            amountMinor: value?.minor.toString() ?? null,
          },
        };
      },
    };
  }
  for (let i = base + 1; i < old.length; i++)
    rows.push(row(old[i], old[i - 1]?.index));
  const add = button(t("newPrice"), () => {
    if (rows.length + base + 1 < 100) {
      rows.push(row());
      update();
      rows.at(-1)!.block.querySelector("button")?.focus();
    }
  });
  add.setAttribute("aria-label", t("newPrice"));
  body.append(el("small", "", t("phaseHelp")), trialAction, trial, stages, add);
  return {
    root,
    trial: () => !!trial.childElementCount,
    read(record: Expense, report: boolean) {
      add.disabled = rows.length + base + 1 >= 100;
      if (trial.childElementCount) {
        record.freeFrom = start.value()!;
        if (
          !start.check(report) ||
          !length.check() ||
          diff(record.freeFrom, occurrence(record, 0)!.due) !==
            Number(length.control.value)
        ) {
          if (report) length.report(t("phaseDateError"));
          throw RangeError("trial");
        }
        if (!record.serviceStart) record.serviceStart = record.freeFrom;
        if (
          record.freeFrom !== x.freeFrom &&
          (x.payments || x.changes || record.anchor < port.today())
        )
          throw RangeError("trial");
      } else {
        if (x.freeFrom && (x.payments || x.changes || x.anchor < port.today()))
          throw RangeError("trial");
        delete record.freeFrom;
      }
      if (!rows.length && old.length === base + 1) return record;
      let index = origin;
      const offers = rows.map((r) => {
        const v = r.read(record, index, report);
        index = v.index;
        return v;
      });
      return withOffers(record, offers, port.today());
    },
  };
}
export function phasePanel(
  x: Expense,
  today: string,
  period: (x: Expense) => string,
) {
  const box = panel("field");
  box.hidden = !phased(x);
  if (box.hidden) return box;
  const first = occurrence(x, 0)!.due,
    free = trialEnd(x);
  const end = [x.serviceEnd, x.billingEnd]
    .filter((d): d is string => !!d)
    .sort()[0];
  const starts = [
    0,
    ...(x.changes ?? []).map((c) => c.index).filter((i) => i > 0),
  ]
    .map((i) => ({ i, date: occurrence(x, i)!.due }))
    .filter((v) => !end || v.date <= end);
  const current = starts.findLastIndex((v) => v.date <= today);
  const stage = (i: number) =>
    i === starts.length - 1 ? "regular" : i === 0 ? "intro" : "promo";
  const rate = (v: Expense) => {
    const m = rates(v)?.monthly;
    return m ? formatMoney(round(m), v.currency) : t("unknown");
  };
  const future = starts[current + 1];
  box.append(
    el("strong", "", t("phases")),
    infoRow(
      t("phaseNow"),
      t(
        end && today > end
          ? "expired"
          : current < 0
            ? x.freeFrom && today >= x.freeFrom
              ? "freeTrial"
              : "notStarted"
            : stage(current),
      ),
    ),
  );
  if (free)
    box.append(
      infoRow(
        t("freeTrial"),
        formatDate(x.freeFrom!) + " – " + formatDate(free),
      ),
    );
  if (starts.length) {
    box.append(infoRow(t("firstCharge"), formatDate(first)));
    if (future) box.append(infoRow(t("transition"), formatDate(future.date)));
    box.append(
      infoRow(t("regularPrice"), rate({ ...x, ...terms(x, starts.at(-1)!.i) })),
      el("strong", "", t("phasePreview")),
    );
  }
  for (const [n, { i, date }] of starts.entries()) {
    const p = { ...x, ...terms(x, i) },
      to = starts[n + 1] ? move(starts[n + 1].date, -1) : end;
    const dates = [];
    for (let j = i; j < i + 4; j++) {
      const o = occurrence(x, j);
      if (!o || (to && o.due > to)) break;
      dates.push(formatDate(o.due));
    }
    box.append(
      infoRow(
        t(stage(n)),
        formatDate(date) + " – " + (to ? formatDate(to) : "…"),
      ),
      infoRow(
        p.amountMinor === null
          ? t("unknown")
          : formatMoney(BigInt(p.amountMinor), p.currency),
        period(p),
      ),
      el("small", "", dates.join(" · ")),
    );
  }
  return box;
}
