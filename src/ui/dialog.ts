import { button, el, iconButton } from "./elements";
import { t } from "../i18n";
type Reason =
  | "cancel"
  | "close"
  | "escape"
  | "backdrop"
  | "back"
  | "save"
  | "discard";
type Options = {
  id: string;
  title: string;
  trigger?: HTMLElement;
  wide?: boolean;
  dirty?: () => boolean;
  onClose?: (r: Reason) => void;
};
type Session = {
  node: HTMLDialogElement;
  body: HTMLElement;
  config: Options;
  scroll: number;
  abort: AbortController;
  pending: boolean;
  trigger: HTMLElement | null;
};
const stack: Session[] = [];
const top = () => stack.at(-1);
export const editing = () => stack.some((s) => s.pending || s.config.dirty?.());
export const modalOpen = () => !!stack.length;
let returning = false;
// Mirror only stack depth. A fast reopen can race a queued history traversal.
function sync() {
  if (returning) return;
  let depth = Number(history.state?.lc) || 0;
  if (depth > stack.length) {
    returning = true;
    history.go(stack.length - depth);
    return;
  }
  while (depth < stack.length) history.pushState({ lc: ++depth }, "");
}
if (history.state?.lc) history.replaceState(null, "");
window.addEventListener("popstate", () => {
  if (returning) {
    returning = false;
    sync();
    return;
  }
  const s = top();
  if (s) {
    dismiss(s, "back");
    sync();
  } else if (history.state?.lc) history.replaceState(null, "");
});
window.addEventListener("beforeunload", (e) => {
  if (editing()) {
    e.preventDefault();
    e.returnValue = true;
  }
});
// Focus the modal itself, never its title or a form control on opening.
// Native focus containment remains active; the body is a fallback for engines
// that cannot focus the dialog element directly.
function focusContainer(s: Session) {
  s.node.focus({ preventScroll: true });
  if (document.activeElement !== s.node) s.body.focus({ preventScroll: true });
}
function finish(s: Session, r: Reason) {
  const index = stack.indexOf(s);
  if (index < 0) return;
  while (stack.length > index) {
    const entry = stack.pop()!;
    entry.abort.abort();
    entry.node.close();
    entry.node.remove();
    const parent = top();
    if (parent) parent.node.inert = false;
    else document.documentElement.classList.remove("locked");
    if (entry.trigger?.isConnected)
      entry.trigger.focus({ preventScroll: true });
    else if (parent) focusContainer(parent);
    else
      document
        .querySelector<HTMLElement>("main")
        ?.focus({ preventScroll: true });
    if (parent) parent.body.scrollTop = entry.scroll;
    entry.config.onClose?.(entry === s ? r : "cancel");
  }
  sync();
}
function dismiss(s: Session, r: Reason) {
  if (s !== top() || s.pending) return;
  if (s.config.dirty?.())
    confirmDialog(
      t("dirty"),
      t("lost"),
      () => finish(s, "discard"),
      t("discard"),
    );
  else finish(s, r);
}
export function dialog(config: Options) {
  if (stack.some((s) => s.config.id === config.id))
    throw Error("Duplicate dialog");
  const node = el("dialog", config.wide ? "wide" : ""),
    body = el("div", "dialog-body stack"),
    heading = el("h2", "", config.title);
  const parent = top(),
    abort = new AbortController(),
    signal = abort.signal;
  const s: Session = {
    config,
    node,
    body,
    scroll: parent?.body.scrollTop ?? 0,
    abort,
    pending: false,
    trigger: config.trigger ?? (document.activeElement as HTMLElement),
  };
  node.id = config.id;
  heading.id = node.id + "-title";
  node.autofocus = true;
  body.tabIndex = -1;
  node.setAttribute("aria-labelledby", heading.id);
  node.setAttribute("aria-modal", "true");
  const close = iconButton(
    "close",
    t("close"),
    () => dismiss(s, "close"),
    "compact quiet",
  );
  const left = el("div", "row"),
    right = el("div", "row"),
    footer = el("footer", "split", left, right);
  node.append(el("header", "split", heading, close), body, footer);
  node.oncancel = (e) => {
    e.preventDefault();
    dismiss(s, "escape");
  };
  node.onclose = () => finish(s, "close");
  let outside = false;
  const beyond = (e: MouseEvent) => {
    const b = node.getBoundingClientRect();
    return (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    );
  };
  node.onpointerdown = (e) => {
    outside = e.button === 0 && beyond(e);
  };
  node.onclick = (e) => {
    if (outside && e.target === node && beyond(e)) dismiss(s, "backdrop");
    outside = false;
  };
  node.onkeydown = (e) => {
    if (e.key !== "Tab" || s !== top()) return;
    const list = [
      ...node.querySelectorAll<HTMLElement>(
        "button,input,select,textarea,a[href],[tabindex]",
      ),
    ].filter(
      (x) =>
        x.tabIndex >= 0 &&
        !x.matches(":disabled") &&
        !x.closest("[inert]") &&
        x.getClientRects().length,
    );
    if (!list.length) {
      e.preventDefault();
      focusContainer(s);
      return;
    }
    const first = list[0]!,
      last = list.at(-1)!;
    const atContainer =
      document.activeElement === node || document.activeElement === body;
    if (e.shiftKey && (document.activeElement === first || atContainer)) {
      e.preventDefault();
      last.focus();
    } else if (
      !e.shiftKey &&
      (document.activeElement === last || atContainer)
    ) {
      e.preventDefault();
      first.focus();
    }
  };
  document.body.append(node);
  try {
    node.showModal();
  } catch (error) {
    node.remove();
    throw error;
  }
  if (parent) parent.node.inert = true;
  stack.push(s);
  document.documentElement.classList.add("locked");
  focusContainer(s);
  sync();
  const vp = window.visualViewport;
  function fit() {
    if (vp) {
      node.style.setProperty("--vh", vp.height + "px");
      node.style.setProperty("--vy", vp.offsetTop + "px");
    }
  }
  fit();
  vp?.addEventListener("resize", fit, { signal });
  vp?.addEventListener("scroll", fit, { signal });
  const observer = new MutationObserver(() => {
    if (!node.isConnected || !node.open) finish(s, "close");
  });
  observer.observe(document.body, { childList: true });
  observer.observe(node, { attributes: true, attributeFilter: ["open"] });
  signal.addEventListener("abort", () => observer.disconnect());
  return {
    node,
    body,
    left,
    right,
    signal,
    setTitle(title: string) {
      heading.textContent = title;
      close.setAttribute("aria-label", (close.title = t("close")));
    },
    cancel: button(t("cancel"), () => dismiss(s, "cancel")),
    done: () => finish(s, "save"),
    pending(value: boolean) {
      s.pending = value;
      node.setAttribute("aria-busy", String(value));
      body.inert = footer.inert = close.disabled = value;
      const save = right.querySelector<HTMLButtonElement>("button.primary");
      if (save) {
        if (value && !save.dataset.idle) {
          save.dataset.idle = save.textContent ?? "";
          save.textContent = t("loading");
        }
        if (!value && save.dataset.idle) {
          save.textContent = save.dataset.idle;
          delete save.dataset.idle;
        }
      }
      if (value) focusContainer(s);
    },
  };
}
export function confirmDialog(
  title: string,
  message: string,
  accept: () => void,
  label = t("confirm"),
  trigger?: HTMLElement,
) {
  const d = dialog({ id: "confirmation", title, trigger });
  d.body.append(el("p", "", message));
  d.right.append(
    d.cancel,
    button(
      label,
      () => {
        d.done();
        accept();
      },
      "danger",
    ),
  );
}
