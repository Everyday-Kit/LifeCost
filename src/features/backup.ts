import { compare, decode, encode, maxBytes } from "../backup/codec";
import type { Data } from "../domain/model";
import { t } from "../i18n";
import { fileInput, el, button } from "../ui/elements";
import { panel, infoRow, notice } from "../ui/display";
import { dialog, confirmDialog } from "../ui/dialog";
import type { Port } from "../data/port";
export function backups(current: () => Port, signal: AbortSignal) {
  const error = notice("alert"),
    status = notice("status"),
    { input: file, trigger: upload } = fileInput(
      t("importData"),
      ".json,application/json",
    );
  const download = button(t("exportData"), () => {
    try {
      const port = current(),
        raw = encode(port.data, port.today(), true),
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
      // Import is never consent to start a network service. A legacy file
      // carries no preferences, so retain this device's choices on replace.
      if (JSON.parse(raw).version === 1) data.fx = port.data.fx;
      else data.fx.auto &&= port.data.fx.auto;
      const diff = compare(port.data, data);
      const d = dialog({ id: "restore", title: t("review"), trigger: upload });
      const problem = notice("alert");
      const card = panel("stack");
      for (const [label, n] of [
        ["categories", data.categories.length],
        ["recurring", data.expenses.length],
        ["items", data.items.length],
        ["added", diff.added],
        ["same", diff.same],
        ["conflicts", diff.conflicts],
      ] as const)
        card.append(
          infoRow(el("span", "", t(label)), el("strong", "", String(n))),
        );
      d.body.append(
        card,
        el("small", "", t("restoreFX")),
        el("p", "", t("privacy")),
        problem,
      );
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
