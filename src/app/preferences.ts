export const system = matchMedia("(prefers-color-scheme: dark)");
export function read(key: string) {
  try {
    return localStorage.getItem("lc-" + key);
  } catch {
    return null;
  }
}
export function write(key: string, value: string) {
  try {
    localStorage.setItem("lc-" + key, value);
    return true;
  } catch {
    return false;
  }
}
export let theme = read("theme") || "system";
function apply() {
  document.documentElement.dataset.theme =
    theme === "system" ? (system.matches ? "dark" : "light") : theme;
}
export function setTheme(value: string) {
  theme = value;
  apply();
  return write("theme", value);
}
system.addEventListener("change", apply);
apply();

// Only an explicit selection pins the first weekday across language changes.
// Read on calendar open so a preference saved in another tab is also visible.
export function weekStart(language: string): 0 | 1 {
  const saved = read("week-start");
  return saved === "0" ? 0 : saved === "1" ? 1 : language === "zh-CN" ? 1 : 0;
}
export function saveWeekStart(value: string) {
  return (value === "0" || value === "1") && write("week-start", value);
}
