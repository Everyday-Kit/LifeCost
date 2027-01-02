import type { Exchange } from "../data/fx-cache";
import type { Port } from "../data/port";
import { yearEnd } from "../domain/schedule";
import { diff, move } from "../domain/dates";
import { round } from "../domain/money";
import { series, originals, paidRows } from "../domain/analysis";
import { movements, grouped } from "../domain/entries";
import { ahead, ownership } from "../domain/cost";
import { kinds, type Item } from "../domain/model";
import { formatDate, formatMoney, t } from "../i18n";
import { card, list, infoRow } from "../ui/display";
import { chart } from "../ui/chart";
import { dateInput } from "../ui/date";
import { button, el, searchInput } from "../ui/elements";
import { choice, compareCost } from "./records";
import { paged } from "./paged";
import { category } from "./categories";
import { currentLine, historicalLine } from "./evidence";
import { itemDetail } from "./items";
import { expenseDetail } from "./recurring";
import { amounts } from "./cash";
export function recurringAnalysis(
  port: Port,
  service: Exchange,
  byType: boolean,
  selection: { from?: string; to?: string; filter?: string },
) {
  const today = port.today(),
    rows = port.data.expenses,
    end = yearEnd(today);
  const from = dateInput({
    today,
    label: t("fromDay"),
    value:
      selection.from ??
      (today.slice(0, 4) === "1000"
        ? "1000-01-01"
        : move(today.slice(0, 7) + "-01", -11, "month")),
  });
  const to = dateInput({
    today,
    label: t("toDay"),
    value: selection.to ?? today,
    max: today,
  });
  const search = searchInput(),
    query = search.input as HTMLInputElement;
  query.value = selection.filter ?? "";
  const box = list(),
    range = list(from.root, to.root, search.root),
    future = list();
  let selected = rows;
  function plot(a: string, b: string, plan: boolean) {
    const s = series(selected, a, b, plan),
      body = card(
        "section",
        el("h2", "", t(plan ? "projection" : "cashTrend")),
        formatDate(a) + " – " + formatDate(b),
      );
    if (!s.groups.length)
      body.append(el("small", "", t(plan ? "nothing" : "noCash")));
    if (s.unknown)
      body.append(el("small", "warning", t("unknownSum") + " · " + s.unknown));
    if (!plan)
      body.append(el("small", "", t("coverage") + " · " + s.months.length));
    for (const { currency: c, points, total } of s.groups) {
      body.append(
        infoRow(t(plan ? "forecast" : "cash"), formatMoney(total, c)),
      );
      if (!plan)
        body.append(
          infoRow(
            t("monthMean"),
            formatMoney(round({ n: total, d: BigInt(s.months.length) }), c),
          ),
        );
      body.append(chart(c, points, (v) => formatMoney(round(v), c)));
    }
    return body;
  }
  function draw() {
    const a = from.value()!,
      b = to.value()!;
    if (a > b || diff(a, b) > 3660) {
      box.replaceChildren(t("rangeHelp"));
      return;
    }
    selection.from = a;
    selection.to = b;
    selection.filter = query.value;
    selected = rows.filter((x) =>
      [
        x.name,
        t(x.type),
        category(port.data.categories.find((c) => c.id === x.categoryId)!),
      ].some((v) => v.toLowerCase().includes(query.value.toLowerCase().trim())),
    );
    future.replaceChildren(plot(today, end, true));
    const actual = paidRows(selected, a, b);
    const totals = plot(a, b, false);
    totals.append(
      historicalLine(actual, port, service),
      currentLine(actual, port, service),
    );
    const groups = new Map<string, typeof actual>();
    for (const r of actual) {
      const k = byType ? r.x.type : r.x.categoryId;
      const g = groups.get(k) ?? [];
      g.push(r);
      groups.set(k, g);
    }
    for (const [id, group] of groups) {
      const title = byType
        ? t(group[0].x.type)
        : category(port.data.categories.find((c) => c.id === id)!);
      totals.append(infoRow(title, amounts(originals(group))));
    }
    if (actual.length)
      totals.append(
        paged(
          actual.sort((a, b) => b.date.localeCompare(a.date)),
          (r) => {
            const open = button(r.x.name, () =>
              expenseDetail(port, service, r.x, open),
            );
            return infoRow(
              open,
              formatDate(r.date),
              formatMoney(BigInt(r.minor), r.currency),
            );
          },
        ),
      );
    box.replaceChildren(totals);
  }
  range.oninput = (e) => {
    if (!(e as InputEvent).isComposing) draw();
  };
  query.addEventListener("compositionend",draw);
  draw();
  return list(range, box, future);
}
export function itemAnalysis(port: Port, service: Exchange) {
  const today = port.today(),
    status = choice(
      "status",
      ["owned", "disposed", "archived"] as const,
      "owned",
    ),
    sort = choice("sort", ["itemDaily", "holding"] as const, "itemDaily"),
    box = list(),
    root = list(status.root, sort.root, box);
  function draw() {
    const rows = port.data.items.filter(
      (x) =>
        !ahead(x, today) &&
        (status.value() === "archived"
          ? x.archived
          : !x.archived &&
            (x.status === "owned") === (status.value() === "owned")),
    );
    const entries = rows.flatMap(movements);
    const summary = card(
      "section",
      el("h2", "", t(status.value()) + " · " + rows.length),
    );
    if (!rows.length) summary.append(t("nothing"));
    else {
      summary.append(
        infoRow(
          t("purchase"),
          amounts(originals(rows.map((x) => movements(x)[0]))),
        ),
        infoRow(t("net"), amounts(originals(entries))),
        historicalLine(entries, port, service),
      );
      for (const k of kinds) {
        const values = rows.flatMap(
          (x) => x.entries?.filter((e) => e.kind === k) ?? [],
        );
        if (values.length)
          summary.append(
            infoRow(
              t(k === "recovery" ? "otherRecovery" : k) + " · " + values.length,
              amounts(originals(values.map((e) => ({ ...e, sign: 1 })))),
            ),
          );
      }
      for (const c of port.data.categories) {
        const members = rows.filter((x) => x.categoryId === c.id);
        if (members.length)
          summary.append(
            infoRow(
              t("net") + " · " + category(c),
              amounts(originals(members.flatMap(movements))),
            ),
          );
      }
      const costs = new Map(rows.map((x) => [x, ownership(x, today)]));
      const dailyMap = new Map(
        rows.map((x) => [
          x,
          grouped(x).size === 1 ? costs.get(x)!.daily : null,
        ]),
      );
      const daily = (x: Item) => dailyMap.get(x)??null;
      rows.sort((a, b) =>
        sort.value() === "holding"
          ? costs.get(b)!.days - costs.get(a)!.days
          : compareCost(a, b, (x) => ("acquired" in x ? daily(x) : null)),
      );
      summary.append(
        el("small", "", t("ranking")),
        paged(rows, (x) => {
          const open = button(x.name, () => itemDetail(port, service, x, open));
          const cost = costs.get(x)!;
          return infoRow(
            open,
            t("holding") + " · " + cost.days,
            daily(x)
              ? formatMoney(round(cost.daily), x.currency)
              : t("mixedItem"),
          );
        }),
      );
    }
    box.replaceChildren(summary);
  }
  root.oninput = draw;
  draw();
  return root;
}
