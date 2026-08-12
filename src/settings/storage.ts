import * as SecureStore from 'expo-secure-store';

const KEY = 'darksoot_settings_v1';

export type AppSettings = {
  soundEnabled: boolean;
  notifyEnabled: boolean;
};

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  notifyEnabled: true,
};

let cache: AppSettings | null = null;

export async function loadSettings(): Promise<AppSettings> {
  if (cache) return cache;
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      cache = { ...DEFAULT_SETTINGS, ...parsed };
      return cache;
    }
  } catch {
    // ignore
  }
  cache = { ...DEFAULT_SETTINGS };
  return cache;
}

export async function saveSettings(next: AppSettings) {
  cache = next;
  await SecureStore.setItemAsync(KEY, JSON.stringify(next));
}

export function getCachedSettings(): AppSettings {
  return cache ?? DEFAULT_SETTINGS;
}
