import { type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";

import { AppContext, type Theme, type ThemePref } from "../../hooks/useApp";
import {
  loadLocale,
  loadSidebar,
  loadThemePref,
  saveLocale,
  saveSidebar,
  saveTheme,
} from "../../lib/prefs";
import {
  applyPalette,
  BUNDLED_FONT,
  fontStack,
  loadFont,
  loadPalette,
  paletteById,
  registerImportedFont,
  reveal,
  saveFont,
  savePalette,
  setViewTransitionsEnabled,
  type Point,
} from "../../lib/appearance";
import { LOCALES, type Locale, assertLocaleParity, strings, type Strings } from "../../lib/i18n";
import { type Route, getRoute, navigate, subscribe } from "../../lib/router";
import { install, register } from "../../lib/hotkeys";
import { ipc } from "../../lib/ipc";
import { ToastHost } from "../ui/ToastHost";
import { Header } from "./Header";
import { Sidebar, NAV } from "./Sidebar";
import { CommandPalette } from "./CommandPalette";

const PAGE_TITLES: Record<string, keyof Strings["nav"]> = {
  overview: "overview",
  providers: "providers",
  models: "models",
  roles: "roles",
  prompts: "prompts",
  skills: "skills",
  agents: "agents",
  mcp: "mcp",
  hooks: "hooks",
  tools: "tools",
  memory: "memory",
  workspaces: "workspaces",
  backup: "backup",
  extensions: "extensions",
  keybindings: "keybindings",
  settings: "settings",
};

export function pageTitle(page: string, t: Strings): string {
  const key = PAGE_TITLES[page];
  return key ? t.nav[key] : t.appName;
}

/** BCP-47-ish tag for the OS locale, used for tooltips on the language control. */
function matchesLocale(tag: string, locale: Locale): boolean {
  return tag.toLowerCase().startsWith(locale);
}

export function AppShell({ children }: { children: (route: Route) => ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const stored = loadLocale();
    return stored === "en" || stored === "zh" ? stored : "zh";
  });
  const [systemLocale, setSystemLocale] = useState<Locale | null>(null);
  const [localePinned, setLocalePinned] = useState(() => loadLocale() !== null);
  const [themePref, setThemePref] = useState<ThemePref>(() => loadThemePref());
  const [route, setRoute] = useState(getRoute());
  const [collapsed, setCollapsed] = useState(() => loadSidebar());
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [palette, setPaletteState] = useState(() => loadPalette());
  const [font, setFontState] = useState(() => loadFont());

  const t = useMemo(() => strings(locale), [locale]);

  // The stored choice is the single source of truth; a fresh install is light.
  const theme: Theme = themePref;

  useEffect(() => subscribe(setRoute), []);

  useEffect(() => {
    if (!("__TAURI_INTERNALS__" in window)) return;
    void ipc
      .nativeViewTransitions()
      .then(setViewTransitionsEnabled)
      .catch(() => setViewTransitionsEnabled(true));
  }, []);

  /*
   * The only place the palette is painted.
   *
   * `setPalette` and `changeTheme` deliberately do not call `applyPalette`
   * themselves: doing it in two places made the effect run again on the next
   * render with the *previous* derived tone, quietly reverting a light/dark
   * switch while the icon and tooltip already said the new one. State changes
   * here, painting follows — and it is a layout effect so the new colours are
   * already in the DOM when View Transitions captures the incoming snapshot.
   */
  useLayoutEffect(() => {
    applyPalette(paletteById(palette), theme === "dark");
    saveTheme(themePref);
    savePalette(palette);
  }, [palette, theme, themePref]);

  useEffect(() => {
    document.documentElement.style.setProperty("--font-sans", fontStack(font));
    saveFont(font);
  }, [font]);

  useEffect(() => {
    if (font === BUNDLED_FONT || font === "system") return;
    let alive = true;
    ipc
      .fontUrl(font)
      .then((url) => {
        if (alive) registerImportedFont(font, url);
      })
      .catch(() => {
        // A missing font file falls back to the system stack, which is a
        // cosmetic degradation, not something worth interrupting the user for.
      });
    return () => {
      alive = false;
    };
  }, [font]);

  // Follow the OS language until the user picks one explicitly.
  useEffect(() => {
    let alive = true;
    ipc
      .systemLocale()
      .then((info) => {
        if (!alive) return;
        const detected = (LOCALES as readonly string[]).find((l) => matchesLocale(info.system, l as Locale));
        const resolved = (detected as Locale | undefined) ?? "en";
        setSystemLocale(resolved);
        if (!localePinned) setLocaleState(resolved);
      })
      .catch(() => setSystemLocale(null));
    return () => {
      alive = false;
    };
  }, [localePinned]);

  /**
   * Switch palette with a circular reveal from the pressed control.
   *
   * The reveal snapshots the old and new frames, so the commit runs inside
   * `flushSync` and the palette is painted by the layout effect above.
   */
  const setPalette = useCallback(
    (id: string, origin?: Point) => {
      if (id === palette) return;
      reveal(() => flushSync(() => setPaletteState(id)), origin, "expand");
    },
    [palette],
  );

  /**
   * Light/dark switch uses the same reveal: the tone is a palette dimension
   * (`applyPalette(..., dark)`), so swapping it changes every colour role at
   * once and a plain boolean flip reads as a flash.
   *
   * Telegram: to dark the new theme grows outward; to light the old theme
   * shrinks inward.
   */
  const changeTheme = useCallback(
    (next: ThemePref, origin?: Point) => {
      if (next === themePref) return;
      reveal(
        () => flushSync(() => setThemePref(next)),
        origin,
        next === "dark" ? "expand" : "contract",
      );
    },
    [themePref],
  );

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    setLocalePinned(true);
    saveLocale(l);
  }, []);

  const setFont = useCallback((family: string) => setFontState(family), []);

  useEffect(() => {
    if (import.meta.env.DEV) assertLocaleParity();
  }, []);
  useEffect(() => install(), []);

  useEffect(() => {
    const offs = [
      register({ id: "palette", keys: "mod+k", description: t.shell.commandPalette, run: () => setPaletteOpen((v) => !v) }),
      register({
        id: "sidebar",
        keys: "mod+b",
        description: t.shell.toggleSidebar,
        run: () => setCollapsed((v) => {
          saveSidebar(!v);
          return !v;
        }),
      }),
      register({ id: "settings", keys: "mod+,", description: t.nav.settings, run: () => navigate("settings") }),
      ...NAV.slice(0, 9).map((item, i) =>
        register({
          id: `nav-${item.page}`,
          keys: `mod+${i + 1}`,
          description: t.nav[item.key],
          run: () => navigate(item.page),
        }),
      ),
    ];
    return () => offs.forEach((off) => off());
  }, [t]);

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      systemLocale,
      t,
      theme,
      themePref,
      setThemePref: changeTheme,
      palette,
      setPalette,
      font,
      setFont,
      paletteOpen,
      setPaletteOpen,
    }),
    [
      locale,
      setLocale,
      systemLocale,
      t,
      theme,
      themePref,
      changeTheme,
      palette,
      setPalette,
      font,
      setFont,
      paletteOpen,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      <div className="flex h-full w-full">
        <Sidebar
          route={route}
          collapsed={collapsed}
          onToggle={() => {
            setCollapsed((v) => {
              saveSidebar(!v);
              return !v;
            });
          }}
          onNavigate={(page) => navigate(page)}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header route={route} onOpenPalette={() => setPaletteOpen(true)} />
          {children(route)}
        </div>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <ToastHost />
    </AppContext.Provider>
  );
}

export { LOCALES };
