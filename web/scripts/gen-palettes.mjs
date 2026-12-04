// Generates `web/src/lib/palettes.ts` from Material Design 3 source colours.
//
// The scheme is generated here, at build time, so the app ships static CSS
// variables instead of a colour-science runtime dependency. Re-run with:
//   cd web && bun run gen:palettes
//
// The teal preset uses Evilo's curated roles. The other presets use
// `SchemeTonalSpot`, so switching them changes the hue family without changing
// the surface/outline relationships.
import { Hct, SchemeTonalSpot, argbFromHex, hexFromArgb } from "@material/material-color-utilities";
import { writeFileSync } from "node:fs";

/** Roles exported to CSS. Names match `--m3-<role>`. */
const ROLES = {
  primary: (s) => s.primaryPalette,
  secondary: (s) => s.secondaryPalette,
  tertiary: (s) => s.tertiaryPalette,
  neutral: (s) => s.neutralPalette,
  "neutral-variant": (s) => s.neutralVariantPalette,
  error: (s) => s.errorPalette,
};

/**
 * Tone per role, taken from the M3 colour-role spec. `light` and `dark` pick
 * different tones from the same palettes, which is how M3 keeps a single hue
 * family legible in both modes.
 */
const TONES = {
  light: {
    primary: 40,
    "on-primary": 100,
    "primary-container": 90,
    "on-primary-container": 10,
    secondary: 40,
    "on-secondary": 100,
    "secondary-container": 90,
    "on-secondary-container": 10,
    tertiary: 40,
    "on-tertiary": 100,
    "tertiary-container": 90,
    "on-tertiary-container": 10,
    error: 40,
    "on-error": 100,
    "error-container": 90,
    "on-error-container": 10,
    background: 98,
    "on-background": 10,
    surface: 98,
    "on-surface": 10,
    "surface-variant": 90,
    "on-surface-variant": 30,
    outline: 50,
    "outline-variant": 80,
    "surface-dim": 87,
    "surface-bright": 98,
    "surface-container-lowest": 100,
    "surface-container-low": 96,
    "surface-container": 94,
    "surface-container-high": 92,
    "surface-container-highest": 90,
    "inverse-surface": 20,
    "on-inverse-surface": 95,
    "inverse-primary": 80,
  },
  dark: {
    primary: 80,
    "on-primary": 20,
    "primary-container": 30,
    "on-primary-container": 90,
    secondary: 80,
    "on-secondary": 20,
    "secondary-container": 30,
    "on-secondary-container": 90,
    tertiary: 80,
    "on-tertiary": 20,
    "tertiary-container": 30,
    "on-tertiary-container": 90,
    error: 80,
    "on-error": 20,
    "error-container": 30,
    "on-error-container": 90,
    background: 6,
    "on-background": 90,
    surface: 6,
    "on-surface": 90,
    "surface-variant": 30,
    "on-surface-variant": 80,
    outline: 60,
    "outline-variant": 30,
    "surface-dim": 6,
    "surface-bright": 24,
    "surface-container-lowest": 4,
    "surface-container-low": 10,
    "surface-container": 12,
    "surface-container-high": 17,
    "surface-container-highest": 22,
    "inverse-surface": 90,
    "on-inverse-surface": 20,
    "inverse-primary": 40,
  },
};

/** Which palette a role's tone is taken from. */
const ROLE_PALETTE = {
  primary: "primary",
  "on-primary": "primary",
  "primary-container": "primary",
  "on-primary-container": "primary",
  secondary: "secondary",
  "on-secondary": "secondary",
  "secondary-container": "secondary",
  "on-secondary-container": "secondary",
  tertiary: "tertiary",
  "on-tertiary": "tertiary",
  "tertiary-container": "tertiary",
  "on-tertiary-container": "tertiary",
  error: "error",
  "on-error": "error",
  "error-container": "error",
  "on-error-container": "error",
  background: "neutral",
  "on-background": "neutral",
  surface: "neutral",
  "on-surface": "neutral",
  "surface-variant": "neutral-variant",
  "on-surface-variant": "neutral-variant",
  outline: "neutral-variant",
  "outline-variant": "neutral-variant",
  "surface-dim": "neutral",
  "surface-bright": "neutral",
  "surface-container-lowest": "neutral",
  "surface-container-low": "neutral",
  "surface-container": "neutral",
  "surface-container-high": "neutral",
  "surface-container-highest": "neutral",
  "inverse-surface": "neutral",
  "on-inverse-surface": "neutral",
  "inverse-primary": "primary",
};

const PALETTES = [
  { id: "indigo", zh: "靛蓝", en: "Indigo", source: "#6366f1" },
  { id: "violet", zh: "紫罗兰", en: "Violet", source: "#8b5cf6" },
  { id: "cyan", zh: "青蓝", en: "Cyan", source: "#06b6d4" },
  { id: "teal", zh: "青绿", en: "Teal", source: "#006a6b" },
  { id: "green", zh: "苔绿", en: "Green", source: "#22c55e" },
  { id: "amber", zh: "琥珀", en: "Amber", source: "#f59e0b" },
  { id: "orange", zh: "橘橙", en: "Orange", source: "#f97316" },
  { id: "rose", zh: "玫瑰", en: "Rose", source: "#f43f5e" },
  { id: "magenta", zh: "品红", en: "Magenta", source: "#d946ef" },
  { id: "slate", zh: "石墨", en: "Slate", source: "#64748b" },
];

/**
 * Curated teal roles from Evilo's design system. The default preset is not a
 * tonal-spot derivation: it uses an explicit white surface on a faint green-grey
 * page, and a green-tinted dark surface instead of the neutral M3 tone.
 */
const EVILO_TEAL = {
  light: {
    primary: "#006a6b",
    "on-primary": "#ffffff",
    "primary-container": "#b5f0ec",
    "on-primary-container": "#003e3f",
    secondary: "#4b6462",
    "on-secondary": "#ffffff",
    "secondary-container": "#d6e7e3",
    "on-secondary-container": "#233b37",
    tertiary: "#795a30",
    "on-tertiary": "#ffffff",
    "tertiary-container": "#f7deb2",
    "on-tertiary-container": "#48330f",
    error: "#ba1a1a",
    "on-error": "#ffffff",
    "error-container": "#ffdad6",
    "on-error-container": "#410002",
    background: "#f7faf9",
    "on-background": "#192522",
    surface: "#ffffff",
    "on-surface": "#192522",
    "surface-variant": "#dce4e1",
    "on-surface-variant": "#51625c",
    outline: "#74847d",
    "outline-variant": "#d6dfd9",
    "surface-dim": "#d7dfdb",
    "surface-bright": "#ffffff",
    "surface-container-lowest": "#ffffff",
    "surface-container-low": "#f0f5f3",
    "surface-container": "#e9f0ee",
    "surface-container-high": "#e2eae7",
    "surface-container-highest": "#dce4e1",
    "inverse-surface": "#2b3532",
    "on-inverse-surface": "#e1ece7",
    "inverse-primary": "#78d6cf",
  },
  dark: {
    primary: "#78d6cf",
    "on-primary": "#003735",
    "primary-container": "#00514e",
    "on-primary-container": "#a4f0e9",
    secondary: "#b4cdc4",
    "on-secondary": "#20352e",
    "secondary-container": "#374b43",
    "on-secondary-container": "#d6e7e3",
    tertiary: "#e8c188",
    "on-tertiary": "#432c0b",
    "tertiary-container": "#5d431f",
    "on-tertiary-container": "#f7deb2",
    error: "#ffb4ab",
    "on-error": "#690005",
    "error-container": "#93000a",
    "on-error-container": "#ffdad6",
    background: "#101716",
    "on-background": "#e1ece7",
    surface: "#131b19",
    "on-surface": "#e1ece7",
    "surface-variant": "#344a40",
    "on-surface-variant": "#b6c8bf",
    outline: "#7f9288",
    "outline-variant": "#344a40",
    "surface-dim": "#0c1210",
    "surface-bright": "#3a4340",
    "surface-container-lowest": "#0c1210",
    "surface-container-low": "#19231f",
    "surface-container": "#1e2924",
    "surface-container-high": "#28342e",
    "surface-container-highest": "#334039",
    "inverse-surface": "#e1ece7",
    "on-inverse-surface": "#192522",
    "inverse-primary": "#006a6b",
  },
};

const OVERRIDES = { teal: EVILO_TEAL };

function schemeFor(palette, dark) {
  const override = OVERRIDES[palette.id];
  if (override) return override[dark ? "dark" : "light"];
  const hct = Hct.fromInt(argbFromHex(palette.source));
  const scheme = new SchemeTonalSpot(hct, dark, 0.0);
  const out = {};
  for (const [role, tone] of Object.entries(TONES[dark ? "dark" : "light"])) {
    const paletteKey = ROLE_PALETTE[role];
    const roles = ROLES[paletteKey](scheme);
    out[role] = hexFromArgb(roles.tone(tone));
  }
  return out;
}

const lines = [
  "// Generated by scripts/gen-palettes.mjs — do not edit by hand.",
  "// M3 palettes, one light and one dark block per palette; teal is Evilo's curated scheme.",
  "",
  "export interface Palette {",
  "  id: string;",
  "  zh: string;",
  "  en: string;",
  "  source: string;",
  "  light: Record<string, string>;",
  "  dark: Record<string, string>;",
  "}",
  "",
  "export const PALETTES: Palette[] = [",
];

for (const p of PALETTES) {
  const light = schemeFor(p, false);
  const dark = schemeFor(p, true);
  lines.push("  {");
  lines.push(`    id: ${JSON.stringify(p.id)},`);
  lines.push(`    zh: ${JSON.stringify(p.zh)},`);
  lines.push(`    en: ${JSON.stringify(p.en)},`);
  lines.push(`    source: ${JSON.stringify(p.source)},`);
  lines.push(`    light: ${JSON.stringify(light, null, 0).replace(/"/g, '"')},`);
  lines.push(`    dark: ${JSON.stringify(dark, null, 0)},`);
  lines.push("  },");
}

lines.push("];", "", "/** Palette used when nothing has been chosen yet. */", 'export const DEFAULT_PALETTE = "teal";', "");

writeFileSync(new URL("../src/lib/palettes.ts", import.meta.url), lines.join("\n"));
console.log(`wrote ${PALETTES.length} palettes`);

// Static CSS so the pre-hydration script only has to set two data attributes;
// doing colour math before first paint would either flash or need a bundle.
const css = [
  "/* Generated by scripts/gen-palettes.mjs — do not edit by hand. */",
  "/* Each palette exposes M3 colour roles as --m3-<role> for both tones. */",
  "",
];
for (const p of PALETTES) {
  const light = schemeFor(p, false);
  const dark = schemeFor(p, true);
  for (const [tone, roles] of [
    ["light", light],
    ["dark", dark],
  ]) {
    css.push(`:root[data-palette="${p.id}"][data-tone="${tone}"] {`);
    for (const [role, value] of Object.entries(roles)) css.push(`  --m3-${role}: ${value};`);
    css.push("}", "");
  }
}
writeFileSync(new URL("../src/styles/palettes.css", import.meta.url), css.join("\n"));
console.log("wrote palettes.css");
