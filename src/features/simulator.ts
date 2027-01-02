import type { Port } from "../data/port";
import type { Exchange } from "../data/fx-cache";
import type { Item } from "../domain/model";
import { ownership } from "../domain/cost";
import { movements, grouped } from "../domain/entries";
import { round, type Fraction } from "../domain/money";
import { inclusive, move, last } from "../domain/dates";
import { project } from "../domain/projection";
import { valuationTotal } from "../domain/historical";
import { button, el } from "../ui/elements";
import { dateInput } from "../ui/date";
import { moneyInput } from "../ui/money";
import { chart, type Point } from "../ui/chart";
import { dialog } from "../ui/dialog";
import { panel, infoRow, list } from "../ui/display";
import { choice } from "./records";
import { formatMoney, formatDate, t } from "../i18n";
export function simulate(
  port: Port,
  service: Exchange,
  item: Item,
  trigger: HTMLElement,
) {
  const d = dialog({ id: "simulator", title: t("simulate"), trigger });
  const today = port.today(),
    actual = ownership(item, today).days,
    min = item.end ?? today,
    fx = port.data.fx;
  const mode = choice(
    "mode",
    ["historyFX", "currentFX", "original"] as const,
    fx.mode === "original" && grouped(item).size === 1
      ? "original"
      : "historyFX",
  );
  const area = list();
  function setup() {
    const original = mode.value() === "original",
      currency = original ? item.currency : fx.base;
    const base = valuationTotal(
      movements(item),
      fx,
      service.history.quotes,
      today,
      mode.value() === "currentFX" ? service.cache.quotes : undefined,
    );
    const value = original
      ? grouped(item).size === 1
        ? grouped(item).get(item.currency)!
        : null
      : base.total;
    if (!value) {
      area.replaceChildren(
        t("incomplete") +
          " " +
          (original ? [...grouped(item).keys()] : base.excluded).join(", "),
      );
      return;
    }
    const net = value;
    const fmt = (v: Fraction) => formatMoney(round(v), currency);
    function amount(key: "extra" | "saleGoal" | "target") {
      const m = moneyInput(
        currency,
        "",
        key === "target" ? 1n : 0n,
        [currency],
        t(key),
        true,
      );
      m.choice.disabled = true;
      return m;
    }
    const extra = amount("extra"),
      sale = amount("saleGoal"),
      target = amount("target");
    const end = dateInput({ today, label: t("horizon"), value: min, min });
    const presets = el("div", "row");
    for (const y of [1, 2, 3, 5]) {
      let v: string;
      try {
        v = move(item.acquired, y, "year");
      } catch {
        v = last;
      }
      const preset = button(y + " " + t(y === 1 ? "year" : "years"), () =>
        end.set(v),
      );
      preset.disabled = v < min;
      presets.append(preset);
    }
    const output = list(),
      comparison = list(),
      compare = button(t("compare"), () => {
        if (snapshot) comparison.replaceChildren(snapshot.cloneNode(true));
      });
    let snapshot: HTMLElement | null = null;
    const form = list(extra.root, sale.root, target.root, presets, end.root);
    function draw() {
      snapshot = null;
      compare.disabled = true;
      const a = extra.value(),
        s = sale.value(),
        v = target.value();
      if (
        (!a && extra.amount.value) ||
        (!s && sale.amount.value) ||
        (!v && target.amount.value) ||
        !end.check()
      ) {
        output.replaceChildren(t("invalid"));
        return;
      }
      const days = inclusive(item.acquired, end.value()!),
        r = project(
          net,
          days,
          actual,
          a?.minor ?? 0n,
          s?.minor ?? 0n,
          v?.minor,
        );
      const points: Point[] = [
        {
          label: t("baseline") + " · " + actual,
          value: { n: net.n, d: net.d * BigInt(actual) },
          actual: true,
          x: 0,
        },
      ];
      const n = Math.min(30, days - actual);
      for (let i = 0; i <= n; i++) {
        const k = n ? actual + Math.round(((days - actual) * i) / n) : actual;
        points.push({
          label: String(k),
          value: { n: r.total.n, d: r.total.d * BigInt(k) },
          x: n ? (k - actual) / (days - actual) : 0,
        });
      }
      snapshot = panel(
        "field",
        infoRow(formatDate(end.value()!), t("holding") + " · " + days),
        infoRow(t("extra"), a ? formatMoney(a.minor, currency) : "—"),
        infoRow(t("saleGoal"), s ? formatMoney(s.minor, currency) : "—"),
        infoRow(t("net"), fmt(r.total)),
        infoRow(t("itemDaily"), fmt(r.daily)),
      );
      if (r.required && v)
        snapshot.append(
          infoRow(t("target"), formatMoney(v.minor, currency)),
          infoRow(t("requiredDays"), String(r.required)),
          infoRow(
            t("remaining"),
            r.remaining ? String(r.remaining) : t("achieved"),
          ),
        );
      compare.disabled = false;
      output.replaceChildren(
        snapshot,
        chart(t("curve"), points, fmt, v ? { n: v.minor, d: 1n } : undefined),
      );
    }
    form.oninput = draw;
    draw();
    area.replaceChildren(
      panel(
        "field",
        infoRow(t("baseline"), fmt(net)),
        infoRow(t("itemDaily"), fmt({ n: net.n, d: net.d * BigInt(actual) })),
        infoRow(t("holding"), String(actual)),
        !original && base.level
          ? t(base.level === 2 ? "veryOldFX" : "oldFX")
          : "",
      ),
      form,
      output,
      compare,
      comparison,
    );
  }
  mode.root.oninput = setup;
  setup();
  d.body.append(el("small", "", t("hypothesis")), mode.root, area);
  d.right.append(button(t("close"), d.done));
}
