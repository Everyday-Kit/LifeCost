import { t } from "../i18n";
import { button, el, icon, iconButton, textInput, type Icon } from "./elements";
import { popup } from "./popup";

export type Option = {
  value: string;
  label: string;
  disabled?: boolean;
  icon?: Icon;
  group?: string;
};
type Range = { start: number; end: number; suffix?: string };
type Items = readonly Option[] | Range;
function range(items: Items): items is Range {
  return "start" in items;
}
function at(items: Items, i: number): Option {
  if (!range(items)) return items[i];
  const value = String(items.start + i);
  return { value, label: value + (items.suffix ?? "") };
}
function index(items: Items, value: string) {
  if (!range(items)) return items.findIndex((o) => o.value === value);
  const n = Number(value);
  return Number.isInteger(n) &&
    String(n) === value &&
    n >= items.start &&
    n <= items.end
    ? n - items.start
    : -1;
}

function listbox(
  anchor: HTMLElement,
  owner: HTMLButtonElement | HTMLInputElement,
  items: Items,
  selected: string,
  choose: (o: Option) => void,
  closed: () => void,
) {
  const { panel, place, close } = popup(anchor, owner, closed, windowRows);
  const virtual = range(items),
    count = virtual ? items.end - items.start + 1 : items.length;
  const rowHeight = parseFloat(
    getComputedStyle(panel).getPropertyValue("--normal"),
  );
  if (anchor.classList.contains("toolbar")) panel.classList.add("code-list");
  const rows = el("div", "choices");
  panel.append(rows);
  if (virtual) rows.style.height = count * rowHeight + "px";
  const id = (i: number) => panel.id + "-" + i;
  const item = (i: number) => at(items, i);
  const available = (i: number) => i >= 0 && i < count && !item(i).disabled;
  const selectedIndex = index(items, selected);
  let active = -1;
  function row(i: number) {
    const o = item(i),
      node = el("div", "choice");
    node.id = id(i);
    node.setAttribute("role", "option");
    node.setAttribute("aria-selected", String(i === selectedIndex));
    node.setAttribute("aria-disabled", String(!!o.disabled));
    node.setAttribute("aria-posinset", String(i + 1));
    node.setAttribute("aria-setsize", String(count));
    node.dataset.value = o.value;
    if (o.icon) node.append(icon(o.icon));
    node.append(el("span", "grow", o.label));
    if (i === selectedIndex) node.append(icon("tick"));
    if (virtual) {
      node.style.position = "absolute";
      node.style.top = i * rowHeight + "px";
    }
    node.onclick = () => {
      if (available(i)) choose(o);
    };
    return node;
  }
  // Only numeric ranges have fixed line height. Keep the active descendant
  // mounted even when touch scrolling moves it outside the visible window.
  function windowRows() {
    if (!virtual) return;
    const start = Math.max(0, Math.floor(panel.scrollTop / rowHeight) - 2);
    const end = Math.min(
      count,
      Math.ceil((panel.scrollTop + panel.clientHeight) / rowHeight) + 2,
    );
    const keep = new Set<number>();
    for (let i = start; i < end; i++) keep.add(i);
    if (active >= 0) keep.add(active);
    for (const node of [...rows.children]) {
      const i = Number(node.getAttribute("aria-posinset")) - 1;
      if (!keep.delete(i)) node.remove();
    }
    // Insert in numeric order for assistive traversal, retaining live
    // nodes under the pointer while the window scrolls in either direction.
    for (const i of keep) {
      const next = [...rows.children].find(
        (n) => Number(n.getAttribute("aria-posinset")) > i + 1,
      );
      rows.insertBefore(row(i), next ?? null);
    }
  }
  if (!virtual) {
    let group: string | undefined,
      container = rows;
    items.forEach((o, i) => {
      if (o.group !== group) {
        group = o.group;
        container = rows;
        if (group) {
          container = el("div", "", el("small", "control-label", group));
          container.setAttribute("role", "group");
          container.setAttribute("aria-label", group);
          rows.append(container);
        }
      }
      container.append(row(i));
    });
  }
  if (!count) rows.append(el("small", "choice", t("noOptions")));
  place();
  if (!panel.isConnected) return;
  panel.onscroll = windowRows;
  function activate(i: number, center = false) {
    if (!available(i)) return;
    rows.querySelector(".active")?.classList.remove("active");
    active = i;
    windowRows();
    const node = document.getElementById(id(i))!;
    node.classList.add("active");
    owner.setAttribute("aria-activedescendant", node.id);
    const y =
      node.getBoundingClientRect().top -
      panel.getBoundingClientRect().top -
      panel.clientTop;
    if (center)
      panel.scrollTop += y - (panel.clientHeight - node.offsetHeight) / 2;
    else if (y < 0) panel.scrollTop += y;
    else if (y + node.offsetHeight > panel.clientHeight)
      panel.scrollTop += y + node.offsetHeight - panel.clientHeight;
    windowRows();
  }
  function step(from: number, by: number) {
    for (let i = from; i >= 0 && i < count; i += by)
      if (available(i)) return activate(i);
  }
  if (available(selectedIndex)) activate(selectedIndex, true);
  else if (owner instanceof HTMLButtonElement) step(0, 1);
  windowRows();
  function key(k: string) {
    if (k === "Home") step(0, 1);
    else if (k === "End") step(count - 1, -1);
    else if (k === "ArrowDown") step(active + 1, 1);
    else if (k === "ArrowUp") step(active < 0 ? count - 1 : active - 1, -1);
    else if (k === "Enter" && active >= 0) choose(item(active));
    else return false;
    return true;
  }
  function search(prefix: string) {
    for (let j = 0; j < count; j++) {
      const i = (Math.max(active, 0) + j) % count;
      if (available(i) && item(i).label.toLowerCase().startsWith(prefix))
        return activate(i);
    }
  }
  return { close, key, search };
}

function init(owner: HTMLElement) {
  owner.setAttribute("role", "combobox");
  owner.setAttribute("aria-haspopup", "listbox");
  owner.setAttribute("aria-expanded", "false");
}

export function pureSelect(
  items: Items,
  value: string,
  change?: (value: string) => void,
  leading?: Icon,
  variant?: "toolbar",
) {
  const control = button(
    "",
    () => (list ? list.close() : open()),
    "pure-select",
  );
  init(control);
  if (variant) control.classList.add(variant);
  let list: ReturnType<typeof listbox> | undefined,
    prefix = "",
    last = 0;
  function set(next: string) {
    list?.close();
    const i = index(items, next),
      option = i < 0 ? undefined : at(items, i);
    control.value = option?.value ?? "";
    control.replaceChildren();
    if (leading) control.append(icon(leading));
    if (option?.icon) control.append(icon(option.icon));
    control.append(
      el("span", "grow", option?.label ?? ""),
      el("span", "select-end", icon("down")),
    );
  }
  function open() {
    control.focus({ preventScroll: true });
    list = listbox(
      control,
      control,
      items,
      control.value,
      (o) => {
        const changed = control.value !== o.value;
        set(o.value);
        control.focus({ preventScroll: true });
        // A repeated explicit choice can pin a recommendation without
        // emitting a false change or reacting to programmatic set().
        control.dispatchEvent(new Event("lc-choice"));
        if (changed) {
          control.dispatchEvent(new Event("input", { bubbles: true }));
          control.dispatchEvent(new Event("change", { bubbles: true }));
          change?.(o.value);
        }
      },
      () => {
        list = undefined;
        prefix = "";
      },
    );
  }
  control.onblur = () => list?.close();
  control.onkeydown = (e) => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === "Tab") {
      list?.close();
      return;
    }
    if (k === "Escape") {
      if (!list) return;
      list.close();
    } else if (k === "Enter" || k === " ") {
      if (list) list.key("Enter");
      else open();
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(k)) {
      if (!list) open();
      list?.key(k);
    } else if (k.length === 1) {
      if (!list) open();
      const now = performance.now();
      prefix = (now - last > 750 ? "" : prefix) + k.toLowerCase();
      last = now;
      list?.search(prefix);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };
  set(value);
  return {
    control,
    set,
    replace(next: Items, selected: string) {
      items = next;
      set(selected);
    },
  };
}

export type Choice = { preset: string } | { custom: string } | null;
type ComboOptions = {
  items?: readonly Option[];
  leading?: Icon;
  arrow?: boolean;
  custom?: boolean;
  change?: (value: Choice) => void;
};
export function comboBox(config: ComboOptions) {
  const input = textInput(),
    root = el("div", "combo"),
    items = config.items ?? [];
  init(input);
  input.autocomplete = "off";
  input.setAttribute("aria-autocomplete", "list");
  if (config.leading) root.append(icon(config.leading));
  root.append(input);
  let list: ReturnType<typeof listbox> | undefined,
    composing = false,
    dirty = false;
  let current: Choice = null;
  function set(value: Choice) {
    list?.close();
    const preset =
      value && "preset" in value
        ? items.find((o) => o.value === value.preset)
        : undefined;
    current = preset
      ? { preset: preset.value }
      : value && "custom" in value && value.custom
        ? value
        : null;
    input.value =
      preset?.label ?? (current && "custom" in current ? current.custom : "");
    dirty = false;
  }
  function commit(value: Choice) {
    const before = current;
    set(value);
    if (JSON.stringify(before) !== JSON.stringify(current))
      config.change?.(current);
  }
  function resolve() {
    if (composing || !dirty) return;
    const text = input.value,
      matches = items.filter((o) => o.label === text);
    if (!text) commit(null);
    else if (matches.length === 1 && !matches[0].disabled)
      commit({ preset: matches[0].value });
    else if (config.custom) commit({ custom: text });
    else set(current);
  }
  function open(filter = false) {
    if (composing || input.disabled) return;
    list?.close();
    const query = input.value.toLowerCase();
    const options = filter
      ? items.filter((o) => o.label.toLowerCase().includes(query))
      : items;
    list = listbox(
      root,
      input,
      options,
      !dirty && current && "preset" in current ? current.preset : "",
      (o) => {
        if (!composing) commit({ preset: o.value });
      },
      () => {
        list = undefined;
      },
    );
  }
  if (config.arrow !== false) {
    const arrow = iconButton("down", t("showOptions"), () => {
      if (input.disabled) return;
      if (document.activeElement !== input)
        arrow.focus({ preventScroll: true });
      if (list) list.close();
      else open();
    });
    // Keep the pointer-only opener out of keyboard traversal and mirror
    // disabled changes even when a parent changes the native input directly.
    const syncDisabled = () => {
      arrow.disabled = input.disabled;
    };
    new MutationObserver(syncDisabled).observe(input, {
      attributes: true,
      attributeFilter: ["disabled"],
    });
    arrow.tabIndex = -1;
    arrow.onmousedown = (e) => e.preventDefault();
    arrow.onkeydown = (e) => {
      if (!list) return;
      if (e.key === "Escape") list.close();
      else if (!list.key(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    root.append(arrow);
  }
  input.onclick = () => {
    if (!list) open(dirty);
  };
  input.addEventListener("compositionstart", () => {
    composing = true;
    list?.close();
  });
  input.addEventListener("compositionend", () => {
    composing = false;
    dirty = true;
    if (document.activeElement === input) open(true);
    else resolve();
  });
  input.oninput = (e) => {
    if (composing || (e as InputEvent).isComposing) return;
    dirty = true;
    if (document.activeElement === input) open(true);
  };
  root.addEventListener("focusout", (e) => {
    if (root.contains(e.relatedTarget as Node | null)) return;
    list?.close();
    resolve();
  });
  input.onkeydown = (e) => {
    if (
      composing ||
      e.isComposing ||
      e.keyCode === 229 ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey
    )
      return;
    const k = e.key;
    if (k === "Tab") {
      list?.close();
      resolve();
      return;
    }
    if (k === "Escape" && (list || dirty)) set(current);
    else if (k === "ArrowDown" || k === "ArrowUp") {
      if (!list) open(dirty);
      list?.key(k);
    } else if (k === "Enter") {
      if (!list?.key(k)) {
        list?.close();
        resolve();
      }
    } else if (!(list && (k === "Home" || k === "End") && list.key(k))) return;
    e.preventDefault();
    e.stopPropagation();
  };
  return { root, input, set, value: () => current };
}
