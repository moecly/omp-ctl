const KEY_LOCALE = "omp-ctl.locale";
const KEY_THEME = "omp-ctl.theme";
const KEY_SIDEBAR = "omp-ctl.sidebar";

export function loadLocale(): string | null {
  return localStorage.getItem(KEY_LOCALE);
}

export function saveLocale(v: string) {
  localStorage.setItem(KEY_LOCALE, v);
}

/** The two tones the UI exposes. A fresh install starts in light. */
export type ThemePref = "dark" | "light";

export function loadThemePref(): ThemePref {
  return localStorage.getItem(KEY_THEME) === "dark" ? "dark" : "light";
}

export function saveTheme(v: ThemePref) {
  localStorage.setItem(KEY_THEME, v);
}

export function loadSidebar(): boolean {
  return localStorage.getItem(KEY_SIDEBAR) === "1";
}

export function saveSidebar(v: boolean) {
  localStorage.setItem(KEY_SIDEBAR, v ? "1" : "0");
}

const KEY_PRESET = "omp-ctl.preset";

export function loadPreset(): string {
  return localStorage.getItem(KEY_PRESET) ?? "";
}

export function savePreset(v: string) {
  if (v) localStorage.setItem(KEY_PRESET, v);
  else localStorage.removeItem(KEY_PRESET);
}
