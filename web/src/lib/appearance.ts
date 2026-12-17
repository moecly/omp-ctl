import { PALETTES, type Palette, DEFAULT_PALETTE } from "./palettes";

export type Point = { x: number; y: number };
export type RevealDirection = "expand" | "contract";

/** Part of the radius the soft edge fades over, matching Telegram's ThemeRevealView. */
const SOFT_EDGE = 0.4;
let revealSequence = 0;

// WebKitGTK hangs in startViewTransition when its DMA-BUF renderer is disabled;
// inside Tauri we start disabled and enable it once the backend confirms it is safe.
let viewTransitionsEnabled = typeof window === "undefined" || !("__TAURI_INTERNALS__" in window);

export function setViewTransitionsEnabled(enabled: boolean) {
  viewTransitionsEnabled = enabled;
}

/** Persisted appearance choices. Theme is separate from the palette. */
export interface Appearance {
  palette: string;
  font: string;
}

const KEY_PALETTE = "omp-ctl.palette";
const KEY_FONT = "omp-ctl.font";

/** Family name of the bundled font, as declared in `app.css`. */
export const BUNDLED_FONT = "ChillRoundM";

export const SYSTEM_FONT = "system";

/**
 * System fallback chain, shared with the `--font-mono` tail in `app.css`.
 *
 * Ordered per platform: `PingFang SC` is the macOS CJK face, `Microsoft YaHei`
 * the Windows one, `Noto Sans CJK SC` the Linux one. Without the explicit
 * `Noto Sans SC` entry Windows picked `Segoe UI Symbol` for punctuation.
 */
export const SYSTEM_STACK = `-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC", sans-serif`;

export function paletteById(id: string): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES.find((p) => p.id === DEFAULT_PALETTE) ?? PALETTES[0];
}

export function loadPalette(): string {
  const v = localStorage.getItem(KEY_PALETTE);
  return v && PALETTES.some((p) => p.id === v) ? v : DEFAULT_PALETTE;
}

export function savePalette(id: string) {
  localStorage.setItem(KEY_PALETTE, id);
}

export function loadFont(): string {
  return localStorage.getItem(KEY_FONT) || BUNDLED_FONT;
}

export function saveFont(family: string) {
  localStorage.setItem(KEY_FONT, family);
}

/**
 * Write one palette's roles onto the document as `--m3-*` variables.
 *
 * Kept out of React so the pre-hydration script in `index.html` can call the
 * same code before first paint (no flash of the wrong palette).
 */
export function applyPalette(palette: Palette, dark: boolean) {
  const root = document.documentElement;
  const roles = dark ? palette.dark : palette.light;
  for (const [role, value] of Object.entries(roles)) {
    root.style.setProperty(`--m3-${role}`, value);
  }
  root.dataset.palette = palette.id;
  root.dataset.tone = dark ? "dark" : "light";
}

/**
 * CSS `font-family` value for a stored font choice.
 *
 * The bundled face is selected by name exactly like an imported one, so both
 * take the quoted branch; only "follow the system" drops the leading family.
 */
export function fontStack(family: string): string {
  const fallback = SYSTEM_STACK;
  if (!family || family === SYSTEM_FONT) return fallback;
  // Imported fonts keep their file stem as the family name.
  return `"${family}", ${fallback}`;
}

/**
 * Telegram's day/night reveal: the outgoing frame is replaced by the incoming
 * one through a soft-edged circle that grows from (or shrinks into) the press
 * point. View Transitions provides the real old/new snapshots; the mask and
 * animation live in app.css (`data-vt` on the root).
 *
 * `expand`: the new theme grows from the point (going dark, picking a palette).
 * `contract`: the old theme shrinks into the point (going light).
 */
export function reveal(
  commit: () => void,
  origin: Point = { x: window.innerWidth - 40, y: 28 },
  direction: RevealDirection = "expand",
) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    commit();
    return;
  }

  const { x, y } = origin;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const root = document.documentElement;

  if (viewTransitionsEnabled && typeof document.startViewTransition === "function" && document.visibilityState !== "hidden") {
    const sequence = ++revealSequence;
    // Includes the feather so the opaque part reaches the far corner at the end.
    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.style.setProperty("--vt-cover", `${radius / (1 - SOFT_EDGE)}px`);

    let timer = 0;
    let committed = false;
    const cleanup = () => {
      if (sequence !== revealSequence) return;
      window.clearTimeout(timer);
      delete root.dataset.vt;
      root.style.removeProperty("--vt-x");
      root.style.removeProperty("--vt-y");
      root.style.removeProperty("--vt-cover");
    };
    try {
      const transition = document.startViewTransition(() => {
        committed = true;
        root.dataset.vt = direction;
        commit();
      });
      transition.finished.catch(() => {}).finally(cleanup);
      // Belt and braces: a transition that never finishes must not leave the
      // root marked as animating, and a WebView that never invokes the update
      // callback (WebKitGTK hangs here) still gets the theme applied.
      timer = window.setTimeout(() => {
        if (sequence !== revealSequence || committed) return;
        cleanup();
        commit();
      }, 1500);
      return;
    } catch {
      cleanup();
      commit();
      return;
    }
  }

  // Fallback when View Transitions is unavailable or unsafe (software-rendered
  // WebKitGTK): a neutral disc grows from the press point and fades over the
  // palette that was already swapped.
  commit();
  const disc = document.createElement("div");
  disc.className = "theme-disc";
  disc.setAttribute("aria-hidden", "true");
  disc.style.setProperty("--disc-x", `${x}px`);
  disc.style.setProperty("--disc-y", `${y}px`);
  disc.style.setProperty("--disc-r", `${radius}px`);
  disc.addEventListener("animationend", () => disc.remove(), { once: true });
  window.setTimeout(() => disc.remove(), 1200);
  document.body.appendChild(disc);
}

/** Make an imported font loadable by injecting an `@font-face` rule. */
export function registerImportedFont(family: string, url: string) {
  const id = `font-${family.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
  if (document.getElementById(id)) return;
  const style = document.createElement("style");
  style.id = id;
  style.textContent = `@font-face{font-family:"${family}";src:url("${url}");font-display:swap;}`;
  document.head.appendChild(style);
}
