import type { Exchange } from "../data/fx-cache";
import { feedback, observations } from "./fx-status";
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
    caption = el("span"),
    root = el(
      "section",
      "row version-row",
      label,
      el("small", "", __VERSION__),
      status,
      action,
    );
  action.append(caption);
  status.setAttribute("role", "status");
  let state: State = "preparing";
  // Measure actual localized text, including platform fallback fonts.
  // Prefer the full status if a shorter action is enough to fit the row.
  function fit() {
    label.textContent = t("version");
    const refresh = state === "update";
    status.setAttribute("aria-label", (status.title = t(state)));
    action.setAttribute(
      "aria-label",
      (action.title = t(refresh ? "refresh" : "check")),
    );
    // Start compact before attachment. Reserve the longer action in the same
    // grid cell and use one threshold across ready/checking/downloading.
    function labelAction(compact: boolean) {
      const next = compact ? "refreshShort" : "refresh",
        idle = compact ? "checkShort" : "check";
      caption.textContent = t(refresh ? next : idle);
      action.dataset.reserve = t(refresh ? idle : next);
    }
    const full = t(state === "checkFailed" ? "checkFailedShort" : state);
    status.textContent = t(short[state]);
    labelAction(true);
    if (!root.clientWidth) return;
    status.textContent = t("downloading");
    labelAction(false);
    if (root.scrollWidth > root.clientWidth) labelAction(true);
    status.textContent = full;
    if (root.scrollWidth > root.clientWidth) labelAction(true);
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
export function pageFooter(service: Exchange) {
  const refresh = button("", () => void service.refresh(), "rate-link"),
    message = el("span"),
    source = el("span"),
    rates = el("div", "footer-rates", source, refresh, message);
  message.setAttribute("role", "status");
  function updateRates() {
    const { status } = service;
    source.textContent =
      t("footerRates") + " · " + service.cache.provider + " · ";
    refresh.textContent = observations(service);
    refresh.title = t("requestFX");
    refresh.setAttribute(
      "aria-label",
      refresh.title +
        " · " +
        service.cache.provider +
        " · " +
        refresh.textContent,
    );
    refresh.disabled = status === "refreshing";
    refresh.setAttribute("aria-busy", String(refresh.disabled));
    message.dataset.state = status;
    message.className = ["fxFailed", "cacheError", "disconnected"].includes(
      status,
    )
      ? "danger-text"
      : "";
    message.textContent = feedback(service);
  }
  window.addEventListener("lc-fx", updateRates);
  const author = el("a", "", "ChrisLee0");
  author.href = "https://github.com/ChrisLee0";
  const action = button(__VERSION__, () => void check(true), "version-link"),
    status = el("span", "release-status"),
    credit = el("span"),
    by = el("span"),
    version = el("span"),
    root = el("footer", "page-footer", credit, by, version, rates, status);
  status.setAttribute("role", "status");
  function update() {
    updateRates();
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
