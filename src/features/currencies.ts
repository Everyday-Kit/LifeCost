import {
  active,
  isCrypto,
  type Active,
  type Currency,
} from "../domain/catalog";
import { ratio, type Preferences, type Manual } from "../domain/fx";
import { t, type Key } from "../i18n";
import { caption, currencyName } from "../i18n/currency";
import type { Port } from "../data/port";
import type { Exchange } from "../data/fx-cache";
import {
  button,
  el,
  field,
  labels,
  radios,
  searchInput,
  textInput,
  toggle,
} from "../ui/elements";
import { dialog, confirmDialog } from "../ui/dialog";
import { notice, panel, infoRow } from "../ui/display";
import { pureSelect } from "../ui/select";
import { dateInput } from "../ui/date";

const codes = Object.keys(active).sort() as Active[];
const options = (all: Currency[]) =>
  all.map((value) => ({ value, label: caption(value) }));
type Dialog = ReturnType<typeof dialog>;
async function save(
  port: Port,
  patch: Partial<Preferences>,
  d: Dialog,
  error: HTMLElement,
) {
  d.pending(true);
  try {
    await port.commit({ ...port.data, fx: { ...port.data.fx, ...patch } });
    return true;
  } catch {
    error.textContent = t("preferenceError");
    return false;
  } finally {
    d.pending(false);
  }
}
function manage(port: Port, trigger: HTMLElement) {
  const fx = port.data.fx,
    chosen = new Set(fx.enabled),
    search = searchInput(),
    list = el("div", "stack"),
    error = notice("alert");
  const d = dialog({
    id: "currencies",
    title: t("manage"),
    trigger,
    dirty: () =>
      chosen.size !== fx.enabled.length ||
      fx.enabled.some((c) => !chosen.has(c)),
  });
  const input = search.input as HTMLInputElement;
  function draw() {
    list.replaceChildren();
    const query = input.value.trim().toLowerCase();
    const matches = codes.filter(
      (c) =>
        !query ||
        [c, currencyName(c, "en"), currencyName(c, "zh-CN")].some((s) =>
          s.toLowerCase().includes(query),
        ),
    );
    for (const crypto of [false, true]) {
      const filtered = matches
        .filter((c) => isCrypto(c) === crypto)
        .sort((a, b) => Number(chosen.has(b)) - Number(chosen.has(a)));
      if (!filtered.length) continue;
      list.append(el("h3", "", t(crypto ? "crypto" : "fiat")));
      for (const c of filtered) {
        const row = toggle(caption(c), chosen.has(c)),
          check = row.querySelector("input")!;
        check.disabled = c === fx.entry || c === fx.base;
        check.onchange = () =>
          check.checked ? chosen.add(c) : chosen.delete(c);
        list.append(row);
      }
    }
    if (!matches.length) list.append(el("small", "", t("noOptions")));
  }
  input.oninput = (e) => {
    if (!(e as InputEvent).isComposing) draw();
  };
  input.addEventListener("compositionend", draw, { signal: d.signal });
  draw();
  d.body.append(search.root, el("small", "", t("protect")), error, list);
  d.right.append(
    d.cancel,
    button(
      t("save"),
      async () => {
        if (await save(port, { enabled: [...chosen] }, d, error)) d.done();
      },
      "primary",
    ),
  );
}

function editRate(port: Port, trigger: HTMLElement, existing?: Manual) {
  const fx = port.data.fx,
    error = notice("alert");
  const available = [
    ...new Set([
      ...fx.enabled,
      ...port.data.expenses.map((x) => x.currency),
      ...port.data.items.map((x) => x.currency),
      ...codes,
    ]),
  ];
  const source = pureSelect(
    options(available),
    existing?.source ?? available.find((c) => c !== fx.base)!,
  ).control;
  const base = pureSelect(options(codes), existing?.base ?? fx.base).control;
  source.disabled = base.disabled = !!existing;
  const date = dateInput({
    today: port.today,
    value: existing?.date ?? port.today(),
    max: port.today(),
    triggerOnly: true,
  });
  const input = textInput(existing?.rate);
  input.inputMode = "decimal";
  const rate = field(t("rate"), input);
  const signature = () =>
      JSON.stringify([source.value, base.value, input.value, date.value()]),
    initial = signature();
  const d = dialog({
    id: "manual-rate",
    title: t(existing ? "editRate" : "addRate"),
    trigger,
    dirty: () => signature() !== initial,
  });
  d.body.append(
    field(t("fromCurrency"), source).root,
    field(t("toCurrency"), base).root,
    rate.root,
    date.root,
    error,
  );
  d.right.append(
    d.cancel,
    button(
      t("save"),
      async () => {
        const next: Manual = {
          source: source.value as Currency,
          base: base.value as Active,
          date: date.control.value,
          rate: input.value.trim(),
        };
        if (
          next.source === next.base ||
          fx.manual.some(
            (m) =>
              m !== existing &&
              m.source === next.source &&
              m.base === next.base,
          )
        ) {
          error.textContent = t("duplicateRate");
          return;
        }
        error.textContent = "";
        try {
          ratio(next.rate);
        } catch {
          rate.report(t("badRate"));
          input.focus();
          return;
        }
        if (!date.check(true)) return;
        if (
          await save(
            port,
            { manual: [...fx.manual.filter((m) => m !== existing), next] },
            d,
            error,
          )
        )
          d.done();
      },
      "primary",
    ),
  );
}

export function fetchInfo(service: Exchange) {
  const { cache, status } = service;
  return [
    t(navigator.onLine ? "online" : "offlineFX"),
    status !== "idle" ? t(status) : "",
    cache.fetchedAt
      ? t("lastFX") +
        " " +
        new Date(cache.fetchedAt).toLocaleString(
          document.documentElement.lang,
        ) +
        " · " +
        cache.received +
        "/" +
        service.possible
      : t("noFetch"),
  ]
    .filter(Boolean)
    .join(" · ");
}
export function preferences(
  current: () => Port,
  service: Exchange,
  d: Dialog,
  root: HTMLElement,
  signal: AbortSignal,
) {
  const error = notice("alert"),
    status = notice("status"),
    observations = el("div", "field");
  const refresh = button(t("requestFX"), () => void service.refresh());
  function update() {
    status.textContent = fetchInfo(service);
    refresh.disabled = !navigator.onLine || service.status === "refreshing";
    const { enabled } = current().data.fx;
    observations.replaceChildren();
    for (const c of enabled) {
      if (c === "USD") continue;
      const q = service.cache.quotes[c];
      observations.append(
        infoRow(
          el("small", "", c),
          el("small", "", q ? q.date + " · " + q.rate : t("noRate")),
        ),
      );
    }
  }
  function draw() {
    const port = current(),
      fx = port.data.fx;
    const persist = async (patch: Partial<Preferences>) => {
      if (!(await save(port, patch, d, error))) draw();
    };
    const manageButton = button(t("manage"), () => manage(port, manageButton));
    const choice = (key: "entry" | "base", label: Key) =>
      field(
        t(label),
        pureSelect(
          options(fx.enabled),
          fx[key],
          (v) => void persist({ [key]: v }),
        ).control,
      ).root;
    const auto = toggle(t("autoFX"), fx.auto, true);
    auto.onchange = () =>
      void persist({ auto: auto.querySelector("input")!.checked });
    const add = button(t("addRate"), () => editRate(port, add));
    const manual = panel(
      "stack",
      infoRow(el("h3", "", t("manual")), add),
      el("small", "", t("manualHelp")),
    );
    for (const m of fx.manual) {
      const edit = button(t("editRate"), () => editRate(port, edit, m));
      const reset = button(
        t("resetRate"),
        () =>
          confirmDialog(
            t("resetRate"),
            t("resetMessage"),
            () => void persist({ manual: fx.manual.filter((r) => r !== m) }),
            t("resetRate"),
            reset,
          ),
        "quiet",
      );
      manual.append(
        el(
          "div",
          "field",
          el("strong", "", m.source + " → " + m.base + " · " + m.rate),
          el("small", "", m.date),
          infoRow(edit, reset),
        ),
      );
    }
    const details = el(
      "details",
      "",
      el("summary", "control-label", t("observed") + " · USD"),
      observations,
    );
    root.replaceChildren(
      error,
      manageButton,
      choice("entry", "entry"),
      choice("base", "display"),
      radios(
        t("mode"),
        labels("original", "converted", "mixed"),
        fx.mode,
        (v) => void persist({ mode: v as Preferences["mode"] }),
      ),
      panel(
        "stack",
        el("h3", "", t("fx")),
        el("small", "", t("networkInfo")),
        infoRow(auto, refresh),
        status,
        details,
      ),
      manual,
    );
    update();
  }
  window.addEventListener("lc-data", draw, { signal });
  window.addEventListener("lc-fx", update, { signal });
  draw();
}
