import { t, type Key } from "../i18n";
import type { State } from "../offline";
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
export function versionRow(check: () => void, signal: AbortSignal) {
  const label = el("strong", "control-label"),
    status = el("span", "badge"),
    action = button("", check),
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
    action.disabled = ["checking", "downloading", "applying"].includes(next);
    action.setAttribute("aria-busy", String(action.disabled));
    fit();
  }
  return { root, update };
}
