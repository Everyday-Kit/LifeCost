import { historyCsv } from "../backup/csv";
import type { Exchange } from "../data/fx-cache";
import { builtin } from "../domain/categories";
import { category } from "./categories";
import { csv } from "../backup/csv";
import { read, write } from "../app/preferences";
import { valid } from "../domain/dates";
import type { Modal } from "./records";
import {
  volume,
  compare,
  readBackup,
  encode,
  historyBytes,
} from "../backup/codec";
import { empty, draft, type Data } from "../domain/model";
import { t, formatDate } from "../i18n";
import { fileInput, el, button, labels } from "../ui/elements";
import { panel, infoRow, notice } from "../ui/display";
import { dialog, confirmDialog } from "../ui/dialog";
import type { Port } from "../data/port";
export function backups(
  current: () => Port,
  signal: AbortSignal,
  parent: Modal,
  service: Exchange,
) {
  const error = notice("alert"),
    status = notice("status"),
    { input: file, trigger: upload } = fileInput(
      t("importData"),
      ".json,application/json",
    );
  const last = el("small");
  function showDate() {
    const value = read("export");
    last.textContent = valid(value)
      ? t("exported") + " · " + formatDate(value)
      : "";
  }
  showDate();
  function downloadFile(format: "json" | "csv" | "history.csv") {
    try {
      const port = current(),
        today = port.today(),
        raw = encode(port.data, today, true);
      const text =
        format === "json"
          ? raw
          : format === "history.csv"
            ? historyCsv(port.data, today, service.history.quotes)
            : csv(
                {
                  ...port.data,
                  categories: port.data.categories.map((c) => ({
                    ...c,
                    name: category(c),
                  })),
                },
                today,
                labels(
                  "id",
                  "name",
                  "category",
                  "type",
                  "currency",
                  "amount",
                  "unit",
                  "count",
                  "date",
                  "nextDue",
                  "renewal",
                  "serviceStart",
                  "serviceEnd",
                  "contractStart",
                  "contractEnd",
                  "billingEnd",
                  "deposit",
                  "purchase",
                  "acquired",
                  "firstUse",
                  "end",
                  "recovery",
                  "net",
                  "holding",
                  "itemDaily",
                  "status",
                  "archived",
                  "manageLink",
                  "notes",
                  "freeFrom",
                  "tracking",
                  "recorded",
                  "warranties",
                  "nearestWarranty",
                ),
              );
      const link = el("a");
      link.download = "LifeCost-" + today + "." + format;
      link.href = URL.createObjectURL(
        new Blob([text], {
          type:
            format === "json" ? "application/json" : "text/csv;charset=utf-8",
        }),
      );
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      if (format === "json") {
        write("export", today);
        showDate();
      }
    } catch (e) {
      error.textContent = t(
        e instanceof Error && e.message === "capacity" ? "capacity" : "error",
      );
    }
  }
  const download = button(t("exportData"), () => downloadFile("json"));
  async function apply(port: Port, data: Data) {
    parent.pending(true);
    error.textContent = status.textContent = "";
    try {
      await port.commit(data);
      status.textContent = t("saved");
    } catch (e) {
      error.textContent = t(
        e instanceof Error && e.message === "conflict" ? "stale" : "error",
      );
    } finally {
      parent.pending(false);
    }
  }
  const clear = button(
    t("clearAll"),
    () => {
      const port = current();
      confirmDialog(
        t("clearAll"),
        t("clearWarning"),
        () => void apply(port, empty()),
        t("clearAll"),
        clear,
      );
    },
    "danger",
  );
  const sample = button(t("sample"), () => {
    const port = current();
    confirmDialog(
      t("sample"),
      t("sampleConfirm"),
      () => {
        const data = port.data,
          today = port.today(),
          stamp = new Date().toISOString();
        const taken = new Set(
          [...data.expenses, ...data.items, ...data.categories].map(
            (x) => x.id,
          ),
        );
        // Only refer to installed defaults. Never recreate a deleted slot or
        // attach an example to an unrelated imported category with a similar name.
        const purpose = (id: "housing" | "subscriptions") =>
          data.categories.some((c) => builtin(c) === id) ? id : "other";
        const examples = [
          {
            ...draft("example-rent", today, stamp),
            name: t("exampleRent"),
            categoryId: purpose("housing"),
            amountMinor: "1080000",
            count: 3,
            type: "contract" as const,
            depositMinor: "720000",
          },
          {
            ...draft("example-sub", today, stamp),
            name: t("exampleSub"),
            categoryId: purpose("subscriptions"),
            type: "subscription" as const,
            amountMinor: "2500",
          },
        ].filter((x) => !taken.has(x.id));
        const items = taken.has("example-item")
          ? []
          : [
              {
                id: "example-item",
                name: t("exampleItem"),
                categoryId: "other",
                icon: "items",
                currency: "CNY" as const,
                notes: "",
                archived: false,
                created: stamp,
                updated: stamp,
                purchaseMinor: "799900",
                acquired: today,
                firstUse: null,
                status: "owned" as const,
                end: null,
                recoveryMinor: null,
                expectedDays: null,
                targetMinor: null,
              },
            ];
        if (!examples.length && !items.length) {
          status.textContent = t("exists");
          return;
        }
        void apply(port, {
          ...data,
          expenses: [...data.expenses, ...examples],
          items: [...data.items, ...items],
        });
      },
      t("sample"),
      sample,
    );
  });
  file.onchange = async () => {
    const source = file.files?.[0];
    file.value = "";
    if (!source) return;
    error.textContent = status.textContent = "";
    try {
      if (source.size > historyBytes) throw Error();
      const port = current(),
        raw = new TextDecoder("utf-8", { fatal: true }).decode(
          await source.arrayBuffer(),
        );
      if (signal.aborted || !upload.isConnected) return;
      const { original, snapshot: data } = readBackup(raw, port.today());
      // Import is never consent to start a network service. A legacy file
      // carries no preferences, so retain this device's choices on replace.
      if (JSON.parse(raw).version === 1) data.fx = port.data.fx;
      else data.fx.auto &&= port.data.fx.auto;
      const diff = compare(port.data, original);
      // Preflight combined limits, including the local FX evidence. The
      // repository will repeat validation and the revision check on commit.
      let overflow = false;
      if (diff.merged)
        try {
          encode(diff.merged, port.today(), true);
        } catch {
          overflow = true;
        }
      const d = dialog({ id: "restore", title: t("review"), trigger: upload });
      const problem = notice("alert");
      const card = panel("stack");
      const counts = volume(data);
      for (const [label, n] of [
        ["categories", data.categories.length],
        ["recurring", data.expenses.length],
        ["items", data.items.length],
        [
          "history",
          data.expenses.reduce((n, x) => n + (x.payments?.length ?? 0), 0),
        ],
        [
          "costHistory",
          data.items.reduce((n, x) => n + (x.entries?.length ?? 0), 0),
        ],
        ["phases", counts.phases],
        ["usage", counts.usage],
        ["warranties", counts.warranties],
        ["presets", counts.presets],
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
      if (overflow) problem.textContent = t("tooLarge");
      if (diff.conflicts) {
        d.body.append(el("small", "warning", t("collision")));
        for (const row of diff.differences) {
          const detail = el(
            "details",
            "",
            el("summary", "control-label", row.id),
          );
          detail.ontoggle = () => {
            if (!detail.open || detail.childElementCount > 1) return;
            for (const [key, value] of [
              ["localValue", row.local],
              ["incoming", row.incoming],
            ] as const)
              detail.append(
                el("strong", "", t(key)),
                el("p", "", JSON.stringify(value)),
              );
          };
          d.body.append(detail);
        }
      }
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
      merge.disabled = overflow || !diff.merged || !diff.added;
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
    last,
    el("small", "", t("backupHelp")),
    el(
      "div",
      "row",
      button(t("csv"), () => downloadFile("csv")),
      button(t("historyCSV"), () => downloadFile("history.csv")),
      sample,
      clear,
    ),
  );
}
