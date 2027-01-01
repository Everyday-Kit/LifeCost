import type { Port } from "../data/port";
import { recurring } from "../features/recurring";
import { backups } from "../features/backup";
import "../styles/base.css";
import "./shell.css";
import { connect, type Repository, type Snapshot } from "../data/store";
import { lang, t, setLanguage } from "../i18n";
import { setTheme, theme } from "./preferences";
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
  brand = el("strong", "row", icon("recurring"), "LifeCost");
const gear = iconButton("settings", t("settings"), settings, "toolbar");
main.tabIndex = -1;
app.append(
  el("header", "bar", el("div", "wrap split", brand, nav, gear)),
  main,
);
let repo: Repository | undefined,
  snapshot: Snapshot | undefined,
  failed = false;
const toast = el("div", "hint");
toast.setAttribute("role", "status");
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
  const route = routes.find((r) => location.hash === "#" + r) ?? "recurring";
  gear.setAttribute("aria-label", t("settings"));
  gear.title = t("settings");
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
  else main.append(el("div", "card", t("soon")));
}
function settings() {
  const d = dialog({ id: "settings", title: t("settings"), trigger: gear });
  const status = el("span", "badge"),
    action = button("", () => void check()),
    error = el("div");
  error.setAttribute("role", "alert");
  function update() {
    status.textContent = t(offline);
    action.textContent = t(offline === "update" ? "refresh" : "check");
  }
  window.addEventListener("lc-offline", update, { signal: d.signal });
  function draw() {
    update();
    d.node.querySelector("h2")!.textContent = t("settings");
    d.node
      .querySelector("header button")!
      .setAttribute("aria-label", t("close"));
    d.node.querySelector("header button")!.setAttribute("title", t("close"));
    d.body.replaceChildren(
      radios(
        t("language"),
        { en: "English", "zh-CN": "简体中文" },
        lang,
        (v) => {
          const ok = setLanguage(v);
          render();
          draw();
          if (!ok) error.textContent = t("preferenceError");
          d.body.querySelector<HTMLInputElement>("input:checked")?.focus();
        },
      ),
      radios(t("theme"), labels("system", "light", "dark"), theme, (v) => {
        if (!setTheme(v)) error.textContent = t("preferenceError");
      }),
      error,
      ...(snapshot && !failed ? [backups(current, d.signal)] : []),
      el(
        "div",
        "panel stack",
        el("strong", "", t(snapshot && !failed ? "local" : "blocked")),
        el("small", "", t("privacy")),
      ),
      el("div", "split", el("small", "", __VERSION__), status),
      action,
    );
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
