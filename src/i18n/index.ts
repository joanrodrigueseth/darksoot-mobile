import { UI, type UiKey } from './ui';
import { getSystemLang, type AppLang } from './locale';

export type { AppLang, LangPreference } from './locale';
export { getSystemLang, resolveLang, detectLocaleTag } from './locale';
export type { UiKey };

let currentLang: AppLang = getSystemLang();
const listeners = new Set<() => void>();

export function getLang(): AppLang {
  return currentLang;
}

export function setCurrentLang(next: AppLang) {
  if (currentLang === next) return;
  currentLang = next;
  listeners.forEach((fn) => fn());
}

export function subscribeLang(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function interpolate(
  template: string,
  vars?: Record<string, string | number>,
): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] != null ? String(vars[key]) : `{${key}}`,
  );
}

export function t(key: UiKey, vars?: Record<string, string | number>): string {
  const dict = UI[currentLang] ?? UI.pt;
  const raw = dict[key] ?? UI.pt[key] ?? key;
  return interpolate(raw, vars);
}

export function localeTag(lang: AppLang = currentLang): string {
  if (lang === 'en') return 'en-US';
  if (lang === 'es') return 'es-ES';
  return 'pt-BR';
}
