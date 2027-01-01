import { editing } from "../ui/dialog";
type State =
  | "preparing"
  | "ready"
  | "unavailable"
  | "update"
  | "latest"
  | "checkFailed";
export let offline: State = "preparing";
let reg: ServiceWorkerRegistration | undefined,
  refresh = false;
function publish(value: State) {
  offline = value;
  window.dispatchEvent(new Event("lc-offline"));
}
async function verify() {
  const active = navigator.serviceWorker.controller;
  if (!active) return;
  const pair = new MessageChannel();
  const result = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), 12000);
    pair.port1.onmessage = (e) => {
      clearTimeout(timer);
      resolve(e.data);
    };
    active.postMessage("verify", [pair.port2]);
  });
  pair.port1.close();
  publish(
    reg?.waiting || (result && result !== __VERSION__)
      ? "update"
      : result
        ? "ready"
        : "unavailable",
  );
}
export async function start() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator))
    return publish("unavailable");
  try {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refresh && !editing()) location.reload();
      else void verify();
    });
    reg = await navigator.serviceWorker.register(
      import.meta.env.BASE_URL + "sw.js",
      { scope: import.meta.env.BASE_URL, updateViaCache: "none" },
    );
    const track = () => {
      const worker = reg?.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller)
          publish("update");
        if (worker.state === "redundant") publish("checkFailed");
      });
    };
    reg.addEventListener("updatefound", track);
    track();
    if (navigator.serviceWorker.controller) await verify();
  } catch {
    publish("unavailable");
  }
}
export async function check() {
  if (editing()) return;
  if (offline === "update") {
    if (reg?.waiting) {
      refresh = true;
      reg.waiting.postMessage("activate");
    } else location.reload();
    return;
  }
  if (!reg) return start();
  try {
    await reg.update();
    await verify();
    if (!reg.installing && offline === "ready") publish("latest");
  } catch {
    publish("checkFailed");
  }
}
