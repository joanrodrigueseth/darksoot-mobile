import * as SecureStore from 'expo-secure-store';

const KEY = 'darksoot_phone_v1';

export type PhoneSettings = {
  wifi: boolean;
  cellular: boolean;
  brightness: number;
  wallpaperCoverId: string | null;
};

export const DEFAULT_PHONE: PhoneSettings = {
  wifi: true,
  cellular: true,
  brightness: 0.92,
  wallpaperCoverId: null,
};

let cache: PhoneSettings | null = null;

function clampBrightness(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return DEFAULT_PHONE.brightness;
  return Math.min(1, Math.max(0.22, n));
}

export async function loadPhoneSettings(): Promise<PhoneSettings> {
  if (cache) return cache;
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PhoneSettings>;
      cache = {
        wifi: parsed.wifi !== false,
        cellular: parsed.cellular !== false,
        brightness: clampBrightness(parsed.brightness),
        wallpaperCoverId: null,
      };
      return cache;
    }
  } catch {
    // ignore
  }
  cache = { ...DEFAULT_PHONE };
  return cache;
}

export async function savePhoneSettings(next: PhoneSettings): Promise<void> {
  cache = {
    ...next,
    brightness: clampBrightness(next.brightness),
  };
  await SecureStore.setItemAsync(KEY, JSON.stringify(cache));
}
