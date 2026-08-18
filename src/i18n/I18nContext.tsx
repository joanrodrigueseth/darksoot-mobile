import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { loadProfile } from '../profile/storage';
import {
  loadSettings,
  saveSettings,
  type LangPreference,
} from '../settings/storage';
import {
  getLang,
  getSystemLang,
  resolveLang,
  setCurrentLang,
  subscribeLang,
  t,
  type AppLang,
} from './index';
import { setStoryPlayerName } from './translate';
import type { UiKey } from './ui';

type I18nValue = {
  lang: AppLang;
  preference: LangPreference;
  ready: boolean;
  t: (key: UiKey, vars?: Record<string, string | number>) => string;
  setPreference: (next: LangPreference) => Promise<void>;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<LangPreference>('system');
  const [lang, setLangState] = useState<AppLang>(getLang);
  const [ready, setReady] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => subscribeLang(() => setTick((n) => n + 1)), []);

  useEffect(() => {
    let alive = true;
    void Promise.all([loadSettings(), loadProfile()]).then(([s, profile]) => {
      if (!alive) return;
      const pref = s.language ?? 'system';
      const resolved = resolveLang(pref);
      setPreferenceState(pref);
      setLangState(resolved);
      setCurrentLang(resolved);
      if (profile.displayName) setStoryPlayerName(profile.displayName);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      if (preference !== 'system') return;
      const next = getSystemLang();
      setLangState(next);
      setCurrentLang(next);
    });
    return () => sub.remove();
  }, [preference]);

  const setPreference = useCallback(async (next: LangPreference) => {
    setPreferenceState(next);
    const resolved = resolveLang(next);
    setLangState(resolved);
    setCurrentLang(resolved);
    const current = await loadSettings();
    await saveSettings({ ...current, language: next });
  }, []);

  const value = useMemo(
    () => ({
      lang,
      preference,
      ready,
      t,
      setPreference,
    }),
    [lang, preference, ready, setPreference],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}
