import { date } from "../domain/dates";
export function today() {
  const d = new Date();
  return date(d.getFullYear(), d.getMonth() + 1, d.getDate());
}
export function refreshClock(run: () => void) {
  let timer: number;
  function schedule() {
    clearTimeout(timer);
    const d = new Date();
    d.setHours(24, 0, 0, 50);
    timer = window.setTimeout(
      () => {
        run();
        schedule();
      },
      Math.max(100, d.getTime() - Date.now()),
    );
  }
  schedule();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      run();
      schedule();
    }
  });
}
