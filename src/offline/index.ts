import { editing } from "../ui/dialog";
export type State =
  | "preparing"
  | "ready"
  | "unavailable"
  | "update"
  | "latest"
  | "checkFailed"
  | "checking"
  | "downloading"
  | "applying";
export let offline: State = "preparing";
let reg: ServiceWorkerRegistration | undefined,
  refresh = false,
  checking = false,
  activationTimer: ReturnType<typeof setTimeout> | undefined;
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
  // The old active worker can finish verification while a new one installs.
  // Do not replace the in-flight installation state with its stale result.
  if (refresh) return;
  if (reg?.installing) return publish("downloading");
  publish(
    reg?.waiting || (result && result !== __VERSION__)
      ? "update"
      : result
        ? "ready"
        : "unavailable",
  );
}
function awaitInstall(worker: ServiceWorker) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => finish(Error("install timeout")), 60000);
    function finish(error?: Error) {
      clearTimeout(timer);
      worker.removeEventListener("statechange", inspect);
      if (error) reject(error);
      else resolve();
    }
    function inspect() {
      if (worker.state === "redundant") finish(Error("install failed"));
      else if (["installed", "activating", "activated"].includes(worker.state))
        finish();
    }
    worker.addEventListener("statechange", inspect);
    inspect();
  });
}
export async function start() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator))
    return publish("unavailable");
  try {
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refresh) {
        clearTimeout(activationTimer);
        refresh = false;
        if (!editing()) {
          location.reload();
          return;
        }
      }
      void verify();
    });
    reg = await navigator.serviceWorker.register(
      import.meta.env.BASE_URL + "sw.js",
      { scope: import.meta.env.BASE_URL, updateViaCache: "none" },
    );
    const track = () => {
      const worker = reg?.installing;
      if (!worker) return;
      publish("downloading");
      worker.addEventListener("statechange", () => {
        if (checking) return; // The explicit check owns its terminal state.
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
  if (editing() || checking || refresh || offline === "downloading") return;
  if (offline === "update") {
    if (reg?.waiting) {
      refresh = true;
      publish("applying");
      activationTimer = setTimeout(() => {
        refresh = false;
        publish("checkFailed");
      }, 30000);
      reg.waiting.postMessage("activate");
    } else {
      publish("applying");
      location.reload();
    }
    return;
  }
  checking = true;
  publish("checking");
  try {
    if (!reg) {
      await start();
      return;
    }
    await reg.update();
    const worker = reg.installing;
    if (worker) {
      publish("downloading");
      await awaitInstall(worker);
    }
    if (reg.waiting) publish("update");
    else {
      await verify();
      if (offline === "ready") publish("latest");
      else if (!navigator.serviceWorker.controller && !reg.installing)
        publish("preparing");
    }
  } catch {
    publish("checkFailed");
  } finally {
    checking = false;
  }
}
