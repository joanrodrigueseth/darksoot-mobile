import { NativeModules, Platform } from 'react-native';

export type AppLang = 'pt' | 'en' | 'es';
export type LangPreference = 'system' | AppLang;

export function getSystemLang(): AppLang {
  const tag = detectLocaleTag().toLowerCase().replace('_', '-');
  if (tag.startsWith('es')) return 'es';
  if (tag.startsWith('en')) return 'en';
  return 'pt';
}

export function resolveLang(preference: LangPreference): AppLang {
  if (preference === 'system') return getSystemLang();
  return preference;
}

export function detectLocaleTag(): string {
  try {
    const intl = Intl.DateTimeFormat().resolvedOptions().locale;
    if (intl) return intl;
  } catch {
    // ignore
  }
  try {
    if (Platform.OS === 'ios') {
      const settings = NativeModules.SettingsManager?.settings;
      return (
        settings?.AppleLocale ||
        settings?.AppleLanguages?.[0] ||
        'pt-BR'
      );
    }
    return NativeModules.I18nManager?.localeIdentifier || 'pt-BR';
  } catch {
    return 'pt-BR';
  }
}
