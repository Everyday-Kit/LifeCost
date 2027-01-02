import { encode } from "../backup/codec";
import { panel, card, notice } from "../ui/display";
import type { Port } from "../data/port";
import { recurring } from "../features/recurring";
import { backups } from "../features/backup";
import "../styles/base.css";
import "./shell.css";
import { connect, type Repository, type Snapshot } from "../data/store";
import { languages, lang, t, setLanguage } from "../i18n";
import { pageFooter, versionRow } from "../ui/version";
import { setTheme, theme, weekStart, saveWeekStart } from "./preferences";
import { refreshClock, today } from "./clock";
import { start, check, offline } from "../offline";
import {
  button,
  icon,
  iconButton,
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

const footer = pageFooter();
const gear = iconButton("settings", t("settings"), settings, "toolbar");
const languageButton = iconButton(
  "language",
  t("switchLanguage"),
  () => {
    const ok = setLanguage(lang === "en" ? "zh-CN" : "en");
    render();
    if (!ok) main.prepend(notice("alert", t("preferenceError")));
  },
  "toolbar",
);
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
      el("div", "row inline-actions", languageButton, gear),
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
    today,
    async commit(data) {
      if (!repo || failed) throw Error("storage");
      const saved = await repo.write(base.revision, data);
      if (snapshot!.revision <= saved.revision) snapshot = saved;
      render();
      toast.textContent = t("saved");
      setTimeout(() => (toast.textContent = ""), 2500);
    },
  };
}
function render() {
  footer.update();
  const route = routes.find((r) => location.hash === "#" + r) ?? "recurring";
  gear.setAttribute("aria-label", t("settings"));
  gear.title = t("settings");
  languageButton.title = t("switchLanguage");
  languageButton.setAttribute("aria-label", languageButton.title);
  nav.replaceChildren(
    ...routes.map((r) => {
      const a = el("a", "", icon(r), t(r));
      a.href = "#" + r;
      if (route === r) a.setAttribute("aria-current", "page");
      return a;
    }),
  );
  main.replaceChildren(
    el(
      "div",
      "split",
      el("h1", "", t(route)),
      el("span", "badge", t("foundation")),
    ),
  );
  if (failed)
    main.append(state("error", t("blocked"), () => location.reload()));
  else if (!snapshot) main.append(state("loading"));
  else if (route === "recurring") main.append(recurring(current()), toast);
  else main.append(card("section", t("soon")));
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
      const bytes = new Blob([encode(data, today())]).size;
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
  function draw() {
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
      radios(t("language"), languages, lang, (v) => {
        const ok = setLanguage(v);
        render();
        draw();
        if (!ok) error.textContent = t("preferenceError");
        d.body.querySelector<HTMLInputElement>("input:checked")?.focus();
      }),
      radios(t("theme"), labels("system", "light", "dark"), theme, (v) => {
        if (!setTheme(v)) error.textContent = t("preferenceError");
      }),
      week,
      error,
      ...(snapshot && !failed ? [backups(current, d.signal)] : []),
      storage,
      version.root,
    );
    version.update(offline);
    d.right.replaceChildren(button(t("close"), d.done, "primary"));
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
