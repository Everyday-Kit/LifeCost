import { el } from "./elements";

let dismiss: (() => void) | undefined;
let sequence = 0;

// Keep the list inside modal focus isolation, but above the transformed,
// clipped dialog. Older engines fall back to a dialog-relative panel.
export function popup(
  anchor: HTMLElement,
  owner: HTMLElement,
  closed: () => void,
  onLayout: () => void,
) {
  dismiss?.();
  const dialog = anchor.closest("dialog"),
    host = dialog ?? document.body;
  const panel = el("div", "option-list"),
    abort = new AbortController(),
    { signal } = abort;
  panel.id = "choices-" + ++sequence;
  panel.setAttribute("role", "listbox");
  panel.setAttribute(
    "aria-label",
    owner.getAttribute("aria-label") ||
      anchor.closest(".field")?.querySelector("label")?.textContent ||
      "",
  );
  const layered = typeof panel.showPopover === "function";
  if (layered) panel.popover = "manual";
  host.append(panel);
  if (layered) panel.showPopover();
  else if (dialog) panel.style.position = "absolute";
  owner.setAttribute("aria-controls", panel.id);
  owner.setAttribute("aria-expanded", "true");
  const vp = window.visualViewport;
  let frame = 0;
  function close() {
    if (signal.aborted) return;
    abort.abort();
    cancelAnimationFrame(frame);
    observer.disconnect();
    resize.disconnect();
    owner.removeAttribute("aria-controls");
    owner.removeAttribute("aria-activedescendant");
    owner.setAttribute("aria-expanded", "false");
    panel.remove();
    dismiss = undefined;
    closed();
  }
  dismiss = close;
  function valid() {
    return (
      anchor.isConnected &&
      !owner.matches(":disabled") &&
      !anchor.closest("[inert]") &&
      (!dialog || dialog.open)
    );
  }
  function place() {
    frame = 0;
    const a = anchor.getBoundingClientRect(),
      clip = anchor.closest(".dialog-body")?.getBoundingClientRect();
    const css = getComputedStyle(panel),
      gap = parseFloat(css.getPropertyValue("--s1"));
    const top =
      (vp?.offsetTop ?? 0) + parseFloat(css.getPropertyValue("--top")) + gap;
    const bottom =
      (vp?.offsetTop ?? 0) +
      (vp?.height ?? innerHeight) -
      parseFloat(css.getPropertyValue("--bottom")) -
      gap;
    if (
      !valid() ||
      !a.width ||
      a.bottom <= Math.max(top, clip?.top ?? top) ||
      a.top >= Math.min(bottom, clip?.bottom ?? bottom)
    )
      return close();
    const bounds =
      !layered && dialog ? dialog.getBoundingClientRect() : undefined;
    const above = a.top - Math.max(top, bounds?.top ?? top) - gap,
      below = Math.min(bottom, bounds?.bottom ?? bottom) - a.bottom - gap;
    if (Math.max(above, below) <= 0) return close();
    const cap = (bottom - top) * 0.6;
    // Compact code triggers reserve a wider, viewport-clamped list for the checkmark.
    const width = anchor.classList.contains("toolbar")
      ? Math.min(
          (vp?.width ?? innerWidth) - 2 * gap,
          Math.max(a.width, 3 * parseFloat(css.getPropertyValue("--toolbar"))),
        )
      : a.width;
    panel.style.width = width + "px";
    const up = below < Math.min(panel.scrollHeight + 2, cap) && above > below;
    panel.style.maxHeight = Math.min(cap, up ? above : below) + "px";
    const left =
      width === a.width
        ? a.left
        : Math.max((vp?.offsetLeft ?? 0) + gap, a.right - width);
    panel.style.left = left - (bounds?.left ?? 0) + "px";
    panel.style.top =
      (up ? a.top - gap - panel.offsetHeight : a.bottom + gap) -
      (bounds?.top ?? 0) +
      "px";
    onLayout();
  }
  function queue() {
    if (!signal.aborted && !frame) frame = requestAnimationFrame(place);
  }
  const observer = new MutationObserver(() => {
    if (!valid()) close();
  });
  for (let node: HTMLElement | null = anchor; node; node = node.parentElement)
    observer.observe(node, {
      childList: true,
      attributes: true,
      attributeFilter: ["open", "inert", "disabled", "hidden"],
    });
  if (anchor !== owner)
    observer.observe(owner, {
      attributes: true,
      attributeFilter: ["disabled"],
    });
  const resize = new ResizeObserver(queue);
  resize.observe(anchor);
  resize.observe(panel);
  // Keyboard resize can move a focused field behind a fixed footer.
  // Let ordinary user scrolling dismiss an off-screen list instead.
  function refit() {
    if (anchor.contains(document.activeElement))
      anchor.scrollIntoView({ block: "nearest" });
    queue();
  }
  window.addEventListener("resize", refit, { signal });
  vp?.addEventListener("resize", refit, { signal });
  vp?.addEventListener("scroll", queue, { signal });
  document.addEventListener(
    "scroll",
    (e) => {
      if (e.target !== panel) queue();
    },
    { capture: true, signal },
  );
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (
        !anchor.contains(e.target as Node) &&
        !panel.contains(e.target as Node)
      ) {
        close();
        // The same outside press must not also dismiss the parent backdrop.
        if (e.target === dialog) e.stopPropagation();
      }
    },
    { capture: true, signal },
  );
  dialog?.addEventListener(
    "cancel",
    (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    },
    { capture: true, signal },
  );
  // Preserve input focus on option press without cancelling touch scrolling.
  panel.onmousedown = (e) => e.preventDefault();
  return { panel, place, close };
}
