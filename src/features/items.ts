import { evidenceFields, evidenceLine, historicalLine } from "./evidence";
import { movements } from "../domain/entries";
import { entries } from "./entries";
import { grouped, inside } from "../domain/entries";
import type { Item } from "../domain/model";
import type { Port } from "../data/port";
import type { Exchange } from "../data/fx-cache";
import { t, formatDate } from "../i18n";
import { ahead, ownership } from "../domain/cost";
import { moneyInput } from "../ui/money";
import { dateInput } from "../ui/date";
import { el, button, state, iconButton } from "../ui/elements";
import { card, badge, panel, list, infoRow, moneyDisplay } from "../ui/display";
import { dialog } from "../ui/dialog";
import {
  actions,
  choice,
  compareCost,
  editorForm,
  filters,
  raw,
  recordFields,
} from "./records";
import { summary, valued } from "./valuation";
import { category } from "./categories";
function itemCost(x: Item, port: Port, service: Exchange) {
  const today = port.today(),
    c = x.currency,
    p = port.data.fx;
  if (ahead(x, today)) return panel("field", t("dateAhead"));
  const { days, daily, net } = ownership(x, today);
  if (grouped(x).size > 1)
    return panel(
      "stack",
      summary(grouped(x), p, service, today, "net"),
      infoRow(t("holding"), String(days)),
      summary(grouped(x, days), p, service, today, "itemDaily"),
    );
  return panel(
    "stack",
    infoRow(t("itemDaily"), valued(c, daily, p, service, today)),
    infoRow(t("holding"), String(days)),
    infoRow(t("net"), valued(c, { n: net, d: 1n }, p, service, today)),
    el("small", "", t("ownershipHelp")),
  );
}
export function itemEditor(
  port: Port,
  service: Exchange,
  trigger: HTMLElement,
  existing?: Item,
  onSave?: () => void,
) {
  const today = port.today(),
    stamp = new Date().toISOString();
  const x: Item = existing ?? {
    id: crypto.randomUUID(),
    name: "",
    currency: port.data.fx.entry,
    categoryId: "other",
    created: stamp,
    updated: stamp,
    notes: "",
    archived: false,
    icon: "items",
    acquired: today,
    firstUse: null,
    status: "owned",
    end: null,
    purchaseMinor: "",
    recoveryMinor: null,
    expectedDays: null,
    targetMinor: null,
  };
  const fields = recordFields(port.data, x),
    price = moneyInput(
      x.currency,
      x.purchaseMinor ? raw(x.purchaseMinor, x.currency) : "",
      0n,
      port.data.fx.enabled,
      t("purchase"),
    );
  price.amount.required = true;
  // Preserve imported future-goal metadata in its original unit.
  price.choice.disabled = x.targetMinor !== null;
  const recovery = price.linked(
    t("recovery"),
    raw(x.recoveryMinor, x.currency),
  );
  const sold = x.entries?.some((e) => e.kind === "resale");
  if (sold) {
    recovery.control.disabled = true;
    price.choice.disabled = true;
  }
  const acquired = dateInput({
    today: port.today,
    label: t("acquired"),
    value: x.acquired,
    max: today,
  });
  let end: ReturnType<typeof dateInput> | undefined;
  const start = dateInput({
    today: port.today,
    label: t("firstUse"),
    value: x.firstUse,
    optional: true,
    max: today,
    disabled: (d) =>
      d < acquired.control.value || (!!end?.value() && d > end.control.value),
  });
  const disposalDate = dateInput({
    today: port.today,
    label: t("end"),
    value: x.end,
    optional: true,
    max: today,
    disabled: (d) => d < acquired.control.value || d < start.control.value,
  });
  end = disposalDate;
  if (sold) {
    disposalDate.control.disabled = true;
    disposalDate.open.disabled = true;
  }
  const status = choice(
    "status",
    ["owned", "sold", "retired"] as const,
    x.status,
  );
  const tracking = modeField(x);
  const disposal = list(
    end.root,
    sold ? el("small", "", t("entryHelp")) : recovery.root,
    el("small", "", t("disposalHelp")),
  );
  const evidence = evidenceFields(port, service, x.evidence);
  const preview = list();
  const { d, form, error, finish } = editorForm(
    port,
    "item",
    existing ? "editItem" : "addItem",
    trigger,
    read,
    onSave,
  );
  function read(report: boolean): Item | null {
    const values = fields.read(report),
      purchase = price.value(report),
      proceeds = recovery.value(report);
    const owned = status.value() === "owned";
    disposal.hidden = owned && !disposalDate.value() && !recovery.control.value;
    if (
      !acquired.check(report) ||
      !start.check(report) ||
      !disposalDate.check(report) ||
      !purchase ||
      proceeds === undefined
    )
      return null;
    if (
      owned
        ? !!disposalDate.value() || proceeds !== null
        : !disposalDate.value()
    ) {
      if (report) error.textContent = t("disposalHelp");
      return null;
    }
    const item = {
      ...x,
      ...values,
      currency: purchase.currency,
      purchaseMinor: purchase.minor.toString(),
      acquired: acquired.value()!,
      firstUse: start.value(),
      status: status.value(),
      end: disposalDate.value(),
      recoveryMinor: proceeds,
    };
    try {
      if (tracking.value() === "off") delete item.mode;
      else item.mode = tracking.value();
      if (
        item.usage?.some(
          ([, d]) => d < item.acquired || (item.end && d > item.end),
        )
      ) {
        if (report) error.textContent = t("usageDates");
        return null;
      }
      if (item.entries?.some((e) => !inside(item, e))) {
        if (report) error.textContent = t("entryHelp");
        return null;
      }
      const proof = evidence.read(
        {
          currency: item.currency,
          minor: item.purchaseMinor,
          date: item.acquired,
        },
        report,
      );
      if (!proof) return null;
      if (Object.keys(proof).length) item.evidence = proof;
      else delete item.evidence;
      ownership(item, port.today());
      return item;
    } catch {
      if (report) error.textContent = t("dateAhead");
      return null;
    }
  }
  function update() {
    const item = read(false);
    preview.replaceChildren(...(item ? [itemCost(item, port, service)] : []));
  }
  const warrantyHint = el("small");
  if (!existing)
    form.append(
      choosePreset(port, "items", (p) => {
        fields.apply(p);
        tracking.set(p.mode);
        warrantyHint.textContent = p.warrantyYears
          ? t("warrantyHint") + " " + p.warrantyYears + " · " + t("hintOnly")
          : "";
        price.applyPreset(p.currency, raw(p.amountMinor, p.currency));
      }),
    );
  form.append(
    fields.title,
    fields.category,
    price.root,
    acquired.root,
    start.root,
    evidence.root,
    status.root,
    disposal,
    preview,
    tracking.root,
    warrantyHint,
    el("small", "", t("usageHelp")),
    fields.notes,
  );
  form.oninput = update;
  window.addEventListener("lc-fx", update, { signal: d.signal });
  update();
  finish();
}
import { choosePreset } from "./presets";
import { modeField, usage } from "./usage";
import { warranties } from "./warranty";
export function itemDetail(
  port: Port,
  service: Exchange,
  x: Item,
  trigger: HTMLElement,
) {
  const d = dialog({ id: "item-detail", title: x.name, trigger });
  const cost = list();
  function update() {
    cost.replaceChildren(itemCost(x, port, service));
  }
  update();
  window.addEventListener("lc-fx", update, { signal: d.signal });
  d.body.append(
    cost,
    infoRow(
      badge(x.status),
      category(port.data.categories.find((c) => c.id === x.categoryId)!),
    ),
    infoRow(t("purchase"), moneyDisplay(BigInt(x.purchaseMinor), x.currency)),
  );
  for (const key of ["acquired", "firstUse", "end"] as const)
    if (x[key]) d.body.append(infoRow(t(key), formatDate(x[key]!)));
  if (!ahead(x, port.today()))
    d.body.append(
      evidenceLine(movements(x)[0], port, service),
      historicalLine(
        movements(x),
        port,
        service,
        ownership(x, port.today()).days,
      ),
    );
  entries(port, x, d, service);
  usage(port, service, x, d);
  warranties(port, x, d);
  if (!ahead(x, port.today())) {
    const sim = button(
      t("simulate"),
      () =>
        void import("./simulator")
          .then((m) => {
            if (!d.signal.aborted) m.simulate(port, service, x, sim);
          })
          .catch(() => {
            sim.textContent = t("error");
          }),
    );
    d.body.append(sim);
  }
  if (x.notes) d.body.append(el("p", "", x.notes));
  actions(port, d, x, (b) => itemEditor(port, service, b, x, d.done));
}
export function items(port: Port, service: Exchange, signal: AbortSignal) {
  const add = button(
    t("addItem"),
    () => itemEditor(port, service, add),
    "primary",
    "add",
  );
  const data = port.data,
    rows = data.items,
    today = port.today();
  if (!rows.length)
    return card("section", state("empty", [el("p", "", t("noItems")), add]));
  const metrics = new Map(
    rows.map((x) => [x, ahead(x, today) ? null : ownership(x, today)]),
  );
  const cards = list(),
    amounts = new Map<Item, HTMLElement>();
  function update() {
    for (const [x, a] of amounts)
      a.replaceChildren(
        metrics.get(x)
          ? grouped(x).size > 1
            ? summary(
                grouped(x, metrics.get(x)!.days),
                data.fx,
                service,
                today,
                "itemDaily",
              )
            : valued(x.currency, metrics.get(x)!.daily, data.fx, service, today)
          : t("dateAhead"),
      );
  }
  function show(selected: Item[], pick: false | ((x: Item) => HTMLElement)) {
    cards.replaceChildren();
    amounts.clear();
    if (!selected.length) cards.append(state("empty", t("noOptions")));
    for (const x of selected) {
      if (pick) {
        cards.append(
          card(
            "article",
            pick(x),
            infoRow(
              category(
                port.data.categories.find((c) => c.id === x.categoryId)!,
              ),
              t(x.archived ? "archived" : "unarchived"),
            ),
          ),
        );
        continue;
      }
      const edit = iconButton("edit", t("editItem") + " · " + x.name, () =>
        itemEditor(port, service, edit, x),
      );
      const detail = button(t("details"), () =>
        itemDetail(port, service, x, detail),
      );
      const amount = list();
      amounts.set(x, amount);
      const nearest =
        !x.archived && x.status === "owned"
          ? x.warranties
              ?.map((w) => w.end)
              .filter((d) => d >= port.today())
              .sort()[0]
          : null;
      cards.append(
        card(
          "article",
          infoRow(
            el("h3", "grow", x.name),
            badge(x.archived ? "archived" : x.status),
            edit,
          ),
          infoRow(t("itemDaily"), amount),
          ...(nearest
            ? [infoRow(t("nearestWarranty"), formatDate(nearest))]
            : []),
          infoRow(
            t("holding") + " · " + (metrics.get(x)?.days ?? "—"),
            el(
              "span",
              "row",
              t("purchase"),
              moneyDisplay(BigInt(x.purchaseMinor), x.currency, "numeric"),
            ),
            detail,
          ),
        ),
      );
    }
    update();
  }
  window.addEventListener("lc-fx", update, { signal });
  const tools = filters(
    port,
    rows,
    "items",
    ["owned", "disposed", "all", "archived"],
    ["itemDaily", "name", "price", "acquired", "holding"],
    (x, v) =>
      v === "all" ||
      (v === "archived"
        ? x.archived
        : !x.archived && (v === "owned") === (x.status === "owned")),
    (a, b, s) =>
      s === "acquired"
        ? b.acquired.localeCompare(a.acquired)
        : s === "holding"
          ? (metrics.get(b)?.days ?? 0) - (metrics.get(a)?.days ?? 0)
          : compareCost(a, b, (v) =>
              "purchaseMinor" in v
                ? s === "price"
                  ? { n: BigInt(v.purchaseMinor), d: 1n }
                  : grouped(v).size === 1
                    ? (metrics.get(v)?.daily ?? null)
                    : null
                : null,
            ),
    show,
  );
  return list(
    infoRow(el("small", "", t("ownershipHelp")), add),
    tools.container,
    cards,
    tools.more,
  );
}
