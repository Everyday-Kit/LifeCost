import { compare, decode, encode, maxBytes } from "../backup/codec";
import type { Data } from "../domain/model";
import { t } from "../i18n";
import { el, button } from "../ui/elements";
import { dialog, confirmDialog } from "../ui/dialog";
import type { Port } from "../data/port";
export function backups(current: () => Port, signal: AbortSignal) {
  const error = el("div"),
    status = el("small"),
    file = el("input");
  error.setAttribute("role", "alert");
  status.setAttribute("role", "status");
  file.type = "file";
  file.accept = ".json,application/json";
  file.hidden = true;
  file.setAttribute("aria-label", t("importData"));
  const download = button(t("exportData"), () => {
    try {
      const port = current(),
        raw = encode(port.data, port.today()),
        link = el("a");
      link.download = "LifeCost-" + port.today() + ".json";
      link.href = URL.createObjectURL(
        new Blob([raw], { type: "application/json" }),
      );
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      error.textContent = t("error");
    }
  });
  const upload = button(t("importData"), () => file.click());
  file.onchange = async () => {
    const source = file.files?.[0];
    file.value = "";
    if (!source) return;
    error.textContent = status.textContent = "";
    try {
      if (source.size > maxBytes) throw Error();
      const port = current(),
        raw = new TextDecoder("utf-8", { fatal: true }).decode(
          await source.arrayBuffer(),
        );
      if (signal.aborted || !upload.isConnected) return;
      const data = decode(raw, port.today());
      const diff = compare(port.data, data);
      const d = dialog({ id: "restore", title: t("review"), trigger: upload });
      const problem = el("div");
      problem.setAttribute("role", "alert");
      const card = el("section", "panel stack");
      for (const [label, n] of [
        ["categories", data.categories.length],
        ["recurring", data.expenses.length],
        ["items", data.items.length],
        ["added", diff.added],
        ["same", diff.same],
        ["conflicts", diff.conflicts],
      ] as const)
        card.append(
          el(
            "div",
            "split",
            el("span", "", t(label)),
            el("strong", "", String(n)),
          ),
        );
      d.body.append(card, el("p", "", t("privacy")), problem);
      async function commit(data: Data) {
        d.pending(true);
        try {
          await port.commit(data);
          status.textContent = t("restored");
          d.done();
        } catch (e) {
          d.pending(false);
          problem.textContent = t(
            e instanceof Error && e.message === "conflict" ? "stale" : "error",
          );
        }
      }
      const merge = button(
        t("merge"),
        () =>
          confirmDialog(
            t("merge"),
            t("confirmMerge"),
            () => void commit(diff.merged!),
            t("merge"),
            merge,
          ),
        "primary",
      );
      merge.disabled = !diff.merged || !diff.added;
      const replace = button(
        t("replace"),
        () =>
          confirmDialog(
            t("replace"),
            t("replaceWarning"),
            () => void commit(data),
            t("replace"),
            replace,
          ),
        "danger",
      );
      d.left.append(replace);
      d.right.append(d.cancel, merge);
    } catch {
      error.textContent = t("invalidFile");
    }
  };
  return el(
    "section",
    "stack",
    el(
      "div",
      "split inline-actions",
      el("strong", "control-label", t("backup")),
      el("div", "row inline-actions", download, upload, file),
    ),
    error,
    status,
  );
}
