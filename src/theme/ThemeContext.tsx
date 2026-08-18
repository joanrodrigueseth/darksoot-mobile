import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance, type ColorSchemeName } from 'react-native';
import {
  loadSettings,
  saveSettings,
  type AppearancePreference,
} from '../settings/storage';
import { paletteFor, type AppColors } from './colors';

export type AppScheme = 'light' | 'dark';

type ThemeContextValue = {
  /** Preferência salva: system | dark | light */
  appearance: AppearancePreference;
  /** Esquema efetivo após resolver o sistema */
  scheme: AppScheme;
  colors: AppColors;
  setAppearance: (next: AppearancePreference) => Promise<void>;
  ready: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveScheme(
  preference: AppearancePreference,
  system: ColorSchemeName,
): AppScheme {
  if (preference === 'light') return 'light';
  if (preference === 'dark') return 'dark';
  return system === 'light' ? 'light' : 'dark';
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [appearance, setAppearanceState] =
    useState<AppearancePreference>('system');
  const [systemScheme, setSystemScheme] = useState<ColorSchemeName>(
    () => Appearance.getColorScheme() ?? 'dark',
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    void loadSettings().then((s) => {
      if (!alive) return;
      setAppearanceState(s.appearance ?? 'system');
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme(colorScheme ?? 'dark');
    });
    return () => sub.remove();
  }, []);

  const setAppearance = useCallback(async (next: AppearancePreference) => {
    setAppearanceState(next);
    const current = await loadSettings();
    await saveSettings({ ...current, appearance: next });
  }, []);

  const scheme = resolveScheme(appearance, systemScheme);
  const colors = paletteFor(scheme);

  useEffect(() => {
    if (!ready) return;
    // Sempre 'light' | 'dark' — no Android, null em setColorScheme crasha
    // (AppearanceModule.setColorScheme exige style non-null).
    Appearance.setColorScheme(scheme);
  }, [scheme, ready]);

  const value = useMemo(
    () => ({
      appearance,
      scheme,
      colors,
      setAppearance,
      ready,
    }),
    [appearance, scheme, colors, setAppearance, ready],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used within AppThemeProvider');
  }
  return ctx;
}
