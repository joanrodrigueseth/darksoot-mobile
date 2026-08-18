import * as SecureStore from 'expo-secure-store';
import type { LangPreference } from '../i18n/locale';

const KEY = 'darksoot_settings_v1';

export type AppearancePreference = 'system' | 'dark' | 'light';
export type { LangPreference };
export type MessageSpeed = 'fast' | 'normal' | 'slow';

export type AppSettings = {
  soundEnabled: boolean;
  notifyEnabled: boolean;
  /** system = segue o SO; dark / light = forçado */
  appearance: AppearancePreference;
  /** system = idioma do aparelho; pt / en / es = forçado */
  language: LangPreference;
  messageSpeed: MessageSpeed;
  fastSpeedOwned: boolean;
};

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  notifyEnabled: true,
  appearance: 'system',
  language: 'system',
  messageSpeed: 'normal',
  fastSpeedOwned: false,
};

export const FAST_SPEED_PRICE = 30;

const SPEED_FACTOR: Record<MessageSpeed, number> = {
  fast: 0.42,
  normal: 1,
  slow: 1.4,
};

function normalizeAppearance(value: unknown): AppearancePreference {
  if (value === 'dark' || value === 'light' || value === 'system') return value;
  return 'system';
}

function normalizeLanguage(value: unknown): LangPreference {
  if (value === 'pt' || value === 'en' || value === 'es' || value === 'system') {
    return value;
  }
  return 'system';
}

function normalizeSpeed(value: unknown): MessageSpeed {
  if (value === 'fast' || value === 'normal' || value === 'slow') return value;
  return 'normal';
}

let cache: AppSettings | null = null;

export async function loadSettings(): Promise<AppSettings> {
  if (cache) return cache;
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      cache = {
        ...DEFAULT_SETTINGS,
        ...parsed,
        appearance: normalizeAppearance(parsed.appearance),
        language: normalizeLanguage(parsed.language),
        messageSpeed: normalizeSpeed(parsed.messageSpeed),
        fastSpeedOwned: Boolean(parsed.fastSpeedOwned),
      };
      return cache;
    }
  } catch {
    // ignore
  }
  cache = { ...DEFAULT_SETTINGS };
  return cache;
}

export async function saveSettings(next: AppSettings) {
  cache = {
    ...next,
    appearance: normalizeAppearance(next.appearance),
    language: normalizeLanguage(next.language),
    messageSpeed: normalizeSpeed(next.messageSpeed),
    fastSpeedOwned: Boolean(next.fastSpeedOwned),
  };
  await SecureStore.setItemAsync(KEY, JSON.stringify(cache));
}

export function getCachedSettings(): AppSettings {
  return cache ?? DEFAULT_SETTINGS;
}

export function effectiveMessageSpeed(
  settings: AppSettings = getCachedSettings(),
): MessageSpeed {
  if (settings.messageSpeed === 'fast' && !settings.fastSpeedOwned) {
    return 'normal';
  }
  return settings.messageSpeed;
}

export function scaleMessageDelay(ms: number): number {
  const factor = SPEED_FACTOR[effectiveMessageSpeed()];
  return Math.max(180, Math.round(ms * factor));
}
