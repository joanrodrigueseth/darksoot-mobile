import * as SecureStore from 'expo-secure-store';

const KEY = 'darksoot_settings_v1';

export type AppearancePreference = 'system' | 'dark' | 'light';

export type AppSettings = {
  soundEnabled: boolean;
  notifyEnabled: boolean;
  /** system = segue o SO; dark / light = forçado */
  appearance: AppearancePreference;
};

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  notifyEnabled: true,
  appearance: 'system',
};

function normalizeAppearance(value: unknown): AppearancePreference {
  if (value === 'dark' || value === 'light' || value === 'system') return value;
  return 'system';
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
  };
  await SecureStore.setItemAsync(KEY, JSON.stringify(cache));
}

export function getCachedSettings(): AppSettings {
  return cache ?? DEFAULT_SETTINGS;
}
