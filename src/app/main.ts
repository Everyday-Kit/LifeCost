import { installation } from "../features/install";
import { dashboard } from "../features/dashboard";
import { items } from "../features/items";
import { preferences } from "../features/currencies";
import { pureSelect } from "../ui/select";
import { exchange } from "../data/fx-cache";
import { defaults, type Active } from "../domain/catalog";
import { portable } from "../backup/codec";
import { panel, notice } from "../ui/display";
import type { Port } from "../data/port";
import { recurring } from "../features/recurring";
import { backups } from "../features/backup";
import "../styles/base.css";
import "./shell.css";
import { connect, type Repository, type Snapshot } from "../data/store";
import {
  dateStyle,
  setDateStyle,
  languages,
  lang,
  t,
  setLanguage,
} from "../i18n";
import { pageFooter, versionRow } from "../ui/version";
import { setTheme, theme, weekStart, saveWeekStart } from "./preferences";
import { refreshClock, today } from "./clock";
import { start, check, offline } from "../offline";
import {
  button,
  icon,
  iconButton,
  languageToggle,
  el,
  labels,
  radios,
  state,
} from "../ui/elements";
import { dialog } from "../ui/dialog";
const routes = ["overview", "recurring", "items", "insights"] as const;
const app = document.querySelector("#app")!,
  main = el("main", "stack"),
  nav = el("nav"),
  logo = el("img"),
  brand = el("strong", "row", logo, "LifeCost");
logo.src = import.meta.env.BASE_URL + "icon.svg";
logo.alt = "";

const service = exchange(() => window.dispatchEvent(new Event("lc-fx")));
const codeOptions = (codes: readonly Active[]) =>
  codes.map((value) => ({ value, label: value }));
const toolbar = pureSelect(
  codeOptions(defaults),
  "CNY",
  async (v) => {
    const port = current();
    const y = window.scrollY;
    try {
      await port.commit({
        ...port.data,
        fx: { ...port.data.fx, base: v as Active },
      });
      window.scrollTo(0, y);
    } catch {
      toolbar.set(current().data.fx.base);
      main.prepend(notice("alert", t("preferenceError")));
    }
  },
  undefined,
  "toolbar",
);
toolbar.control.dataset.testid = "base";
const footer = pageFooter(service);
const gear = iconButton("settings", t("settings"), settings, "toolbar");
const language = languageToggle(() => {
  const ok = setLanguage(lang === "en" ? "zh-CN" : "en");
  render();
  if (!ok) main.prepend(notice("alert", t("preferenceError")));
});
const languageButton = language.control;
gear.dataset.testid = "settings";
languageButton.dataset.testid = "language-toggle";
app.classList.add("app-shell");
main.tabIndex = -1;
app.append(
  el(
    "header",
    "bar",
    el(
      "div",
      "wrap split",
      brand,
      nav,
      el("div", "row inline-actions", toolbar.control, languageButton, gear),
    ),
  ),
  main,
  footer.root,
);
let repo: Repository | undefined,
  snapshot: Snapshot | undefined,
  failed = false;
const toast = notice("status");
function current(): Port {
  const base = snapshot!;
  return {
    data: base.data,
    latest: current,
    today,
    async commit(data, strict = false) {
      if (!repo || failed) throw Error("storage");
      // A toolbar change in another tab must not invalidate a record draft.
      // Rebase only over an isolated base change. The repository still checks
      // the observed revision inside its write transaction.
      const latest = snapshot!;
      let revision = base.revision;
      if (
        !strict &&
        latest.revision !== revision &&
        data.fx === base.data.fx &&
        JSON.stringify({
          ...base.data,
          fx: { ...base.data.fx, base: latest.data.fx.base },
        }) === JSON.stringify(latest.data)
      ) {
        data = { ...data, fx: latest.data.fx };
        revision = latest.revision;
      }
      const saved = await repo.write(revision, data);
      if (snapshot!.revision <= saved.revision) snapshot = saved;
      render();
      toast.textContent = t("saved");
      setTimeout(() => (toast.textContent = ""), 2500);
    },
  };
}
let view = new AbortController();
function render() {
  view.abort();
  view = new AbortController();
  footer.update();
  toolbar.control.disabled = !snapshot || failed;
  toolbar.control.setAttribute("aria-label", t("display"));
  if (snapshot) {
    const fx = snapshot.data.fx;
    toolbar.replace(codeOptions(fx.enabled), fx.base);
    service.enable(!failed && fx.auto);
  }
  const route = routes.find((r) => location.hash === "#" + r) ?? "recurring";
  gear.setAttribute("aria-label", t("settings"));
  gear.title = t("settings");
  language.update();
  nav.replaceChildren(
    ...routes.map((r) => {
      const a = el("a", "", icon(r), t(r));
      a.href = "#" + r;
      if (route === r) a.setAttribute("aria-current", "page");
      return a;
    }),
  );
  main.replaceChildren(el("div", "split", el("h1", "", t(route))));
  if (snapshot?.near) main.append(notice("status", t("nearCap")));
  if (failed)
    main.append(state("error", t("blocked"), () => location.reload()));
  else if (!snapshot) main.append(state("loading"));
  else if (route === "recurring")
    main.append(
      recurring(current(), service, view.signal, () => current().data.fx),
      toast,
    );
  else if (route === "items")
    main.append(items(current(), service, view.signal), toast);
  else
    main.append(
      dashboard(current(), service, view.signal, route === "insights"),
      toast,
    );
  window.dispatchEvent(new Event("lc-data"));
}
function settings() {
  const d = dialog({ id: "settings", title: t("settings"), trigger: gear });
  const version = versionRow(() => void check(), d.signal),
    error = notice("alert"),
    storage = panel();
  function updateStorage() {
    const data = failed ? undefined : snapshot?.data;
    storage.replaceChildren(el("strong", "", t(data ? "local" : "blocked")));
    if (data) {
      const count = (n: number) => n.toLocaleString(lang);
      // UTF-8 size of the portable v2 data envelope, not database overhead
      // or origin-wide Cache Storage (which may include other apps).
      const bytes = new Blob([portable(data)]).size;
      const units = ["KB", "MB", "GB"];
      let size = bytes / 1000,
        unit = 0;
      while (size >= 1000 && unit < units.length - 1) {
        size /= 1000;
        unit++;
      }
      const formatted =
        new Intl.NumberFormat(lang, {
          maximumFractionDigits: 1,
        }).format(size) +
        " " +
        units[unit];
      storage.append(
        el(
          "small",
          "",
          [
            t("categories") + " " + count(data.categories.length),
            t("recurring") + " " + count(data.expenses.length),
            t("items") + " " + count(data.items.length),
          ].join(" · "),
        ),
        el("small", "split", t("dataSize"), el("strong", "", formatted)),
      );
    }
    storage.append(el("small", "", t("privacy")));
  }
  window.addEventListener("lc-data", updateStorage, { signal: d.signal });
  d.node.classList.add("stable");
  let section = "general",
    session = new AbortController();
  d.signal.addEventListener("abort", () => session.abort());
  function draw() {
    session.abort();
    session = new AbortController();
    const tabs = radios(
      t("settings"),
      labels("general", "preferences"),
      section,
      (v) => {
        section = v;
        draw();
        d.body.scrollTop = 0;
        d.body
          .querySelector<HTMLInputElement>("input:checked")
          ?.focus({ preventScroll: true });
      },
    );
    tabs.querySelector("legend")!.hidden = true;
    d.right.replaceChildren(button(t("close"), d.done, "primary"));
    if (section === "preferences") {
      const root = el("div", "stack");
      d.body.replaceChildren(tabs, root);
      if (snapshot && !failed)
        preferences(current, service, d, root, session.signal);
      else root.append(notice("alert", t("blocked")));
      return;
    }
    updateStorage();
    d.setTitle(t("settings"));
    const week = radios(
      t("weekStarts"),
      { "0": t("sunday"), "1": t("monday") },
      String(weekStart(lang)),
      (v) => {
        if (!saveWeekStart(v)) {
          error.textContent = t("preferenceError");
          const saved = weekStart(lang);
          week
            .querySelectorAll("input")
            .forEach((r) => (r.checked = r.value === String(saved)));
        }
      },
      true,
      true,
    );
    d.body.replaceChildren(
      tabs,
      radios(t("language"), languages, lang, (v) => {
        const ok = setLanguage(v);
        render();
        draw();
        if (!ok) error.textContent = t("preferenceError");
        d.body.querySelectorAll<HTMLInputElement>("input:checked")[1]?.focus();
      }),
      radios(t("theme"), labels("system", "light", "dark"), theme, (v) => {
        if (!setTheme(v)) error.textContent = t("preferenceError");
      }),
      week,
      radios(
        t("dateFormat"),
        labels("localizedDate", "isoDate"),
        dateStyle,
        (v) => {
          if (setDateStyle(v)) render();
          else {
            error.textContent = t("preferenceError");
            draw();
          }
        },
      ),
      error,
      ...(snapshot && !failed
        ? [backups(current, session.signal, d, service)]
        : []),
      storage,
      installation(),
      version.root,
    );
    version.update(offline);
  }
  draw();
}
async function reload() {
  try {
    if (!repo) return;
    const current = await repo.read();
    if (!snapshot || current.revision >= snapshot.revision) snapshot = current;
    render();
  } catch {
    failed = true;
    render();
  }
}
async function boot() {
  render();
  try {
    repo = await connect(today, reload, () => {
      failed = true;
      render();
    });
    await reload();
    requestAnimationFrame(() =>
      requestAnimationFrame(() => void service.load()),
    );
  } catch {
    failed = true;
    render();
  }
}
window.addEventListener("hashchange", () => {
  render();
  main.focus();
  window.scrollTo(0, 0);
});
refreshClock(reload);
void boot();
requestAnimationFrame(() => requestAnimationFrame(() => void start()));
