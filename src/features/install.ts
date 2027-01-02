import { button, el } from "../ui/elements";
import { dialog } from "../ui/dialog";
import { notice } from "../ui/display";
import { t } from "../i18n";
export function installation() {
  const open = button(t("install"), () => {
    const d = dialog({
      id: "installation",
      title: t("install"),
      trigger: open,
    });
    const status = notice("status"),
      persist = button(t("persist"), () => void inspect(true));
    async function inspect(request = false) {
      persist.disabled = true;
      try {
        // Query only on opening help. A permissions request must be a direct
        // consequence of a user gesture, never an implicit startup side effect.
        const store = navigator.storage;
        const granted = request
          ? await store.persist()
          : await store.persisted();
        if (d.signal.aborted) return;
        const supported = typeof store.persist === "function";
        status.textContent = t(
          granted ? "kept" : supported ? "temporary" : "noPersist",
        );
        persist.disabled = granted || !supported;
      } catch {
        status.textContent = t("noPersist");
      }
    }
    d.body.append(
      ...(
        ["installInfo", "apple", "android", "desktop", "privacy"] as const
      ).map((k) => el("p", "", t(k))),
      status,
      persist,
    );
    d.right.append(button(t("close"), d.done, "primary"));
    void inspect();
  });
  return open;
}
