import { t, type Key } from "../i18n";
import { busy, offline, check, type State } from "../offline";
import { button, el } from "./elements";

const short: Record<State, Key> = {
  preparing: "prepareShort",
  ready: "readyShort",
  latest: "readyShort",
  unavailable: "unavailableShort",
  checking: "checkingShort",
  downloading: "downloadShort",
  applying: "applyShort",
  update: "updateShort",
  checkFailed: "failedShort",
};
export function versionRow(onCheck: () => void, signal: AbortSignal) {
  const label = el("strong", "control-label"),
    status = el("span", "badge"),
    action = button("", onCheck),
    root = el(
      "section",
      "row version-row",
      label,
      el("small", "", __VERSION__),
      status,
      action,
    );
  status.setAttribute("role", "status");
  let state: State = "preparing";
  // Measure actual localized text, including platform fallback fonts.
  // Prefer the full status if a shorter action is enough to fit the row.
  function fit() {
    label.textContent = t("version");
    const refresh = state === "update";
    status.setAttribute("aria-label", (status.title = t(state)));
    status.textContent = t(
      state === "checkFailed" ? "checkFailedShort" : state,
    );
    action.setAttribute(
      "aria-label",
      (action.title = action.textContent = t(refresh ? "refresh" : "check")),
    );
    if (!root.clientWidth) return;
    if (root.scrollWidth > root.clientWidth)
      action.textContent = t(refresh ? "refreshShort" : "checkShort");
    if (root.scrollWidth > root.clientWidth)
      status.textContent = t(short[state]);
  }
  const size = new ResizeObserver(fit);
  size.observe(root);
  signal.addEventListener("abort", () => size.disconnect());
  function update(next: State) {
    state = next;
    action.disabled = busy(next);
    action.setAttribute("aria-busy", String(action.disabled));
    fit();
  }
  window.addEventListener("lc-offline", () => update(offline), { signal });
  update(offline);
  return { root, update };
}

// One page-lifetime view. Keep its action mounted across route, data and
// language changes so a status transition never moves keyboard focus.
export function pageFooter() {
  const author = el("a", "", "ChrisLee0");
  author.href = "https://github.com/ChrisLee0";
  const action = button(__VERSION__, () => void check(true), "version-link"),
    status = el("span", "release-status"),
    credit = el("span"),
    by = el("span"),
    version = el("span"),
    root = el("footer", "page-footer", credit, by, version, status);
  status.setAttribute("role", "status");
  function update() {
    credit.textContent = t("copyright");
    by.replaceChildren(t("developer"), author);
    if (!version.firstChild)
      version.append(document.createTextNode(""), action);
    version.firstChild!.textContent = t("releaseLabel");
    action.title = t("automatic");
    action.setAttribute(
      "aria-label",
      t("releaseLabel") + __VERSION__ + " · " + action.title,
    );
    action.disabled = busy(offline);
    action.setAttribute("aria-busy", String(action.disabled));
    status.dataset.state = offline;
    status.textContent =
      offline === "latest"
        ? t("currentVersion")
        : offline === "ready" || offline === "preparing"
          ? ""
          : offline === "checkFailed" && !navigator.onLine
            ? t("disconnected")
            : t(offline);
  }
  window.addEventListener("lc-offline", update);
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  return { root, update };
}
