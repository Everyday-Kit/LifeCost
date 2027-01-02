import { editing, modalOpen } from "../ui/dialog";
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
// Ignore late replies from background checks after a user action or worker swap.
let generation = 0;
async function verify() {
  const ticket = ++generation;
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
  if (
    ticket !== generation ||
    refresh ||
    active !== navigator.serviceWorker.controller
  )
    return;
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
let starting: Promise<void> | undefined;
export function start() {
  if (reg) return Promise.resolve();
  return (starting ??= register().finally(() => {
    starting = undefined;
  }));
}
function changed() {
  if (refresh) {
    clearTimeout(activationTimer);
    refresh = false;
    if (!editing()) {
      location.reload();
      return;
    }
  }
  void verify().catch(() => publish("unavailable"));
}
async function register() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator))
    return publish("unavailable");
  try {
    navigator.serviceWorker.addEventListener("controllerchange", changed);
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
export function busy(state: State) {
  return ["checking", "downloading", "applying"].includes(state);
}
function apply() {
  if (editing()) return;
  publish("applying");
  if (!reg?.waiting) {
    // A sibling may already have activated this release.
    location.reload();
    return;
  }
  refresh = true;
  activationTimer = setTimeout(() => {
    refresh = false;
    publish("checkFailed");
  }, 30000);
  try {
    reg.waiting.postMessage("activate");
  } catch {
    clearTimeout(activationTimer);
    refresh = false;
    publish("checkFailed");
  }
}
export async function check(autoApply = false) {
  if (editing() || checking || refresh || busy(offline)) return;
  if (offline === "update") return apply();
  checking = true;
  generation++;
  publish("checking");
  try {
    if (!navigator.onLine) return publish("checkFailed");
    if (!reg) await start();
    if (!reg) return;
    if (!reg.installing && !reg.waiting) await reg.update();
    const worker = reg.installing;
    if (worker) {
      publish("downloading");
      await awaitInstall(worker);
    }
    if (reg.waiting) publish("update");
    else if (navigator.serviceWorker.controller) {
      await verify();
      if (offline === "ready") publish("latest");
    } else publish("preparing");
    // A footer check can finish after an editor opens. Leave a verified
    // release pending in that case. Settings always requires a second click.
    if (autoApply && !modalOpen() && (offline as State) === "update") apply();
  } catch {
    publish("checkFailed");
  } finally {
    checking = false;
  }
}
