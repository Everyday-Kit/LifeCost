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
