import * as SecureStore from 'expo-secure-store';

const KEY = 'darksoot_profile_v1';

export type UserProfile = {
  displayName: string;
  bio: string;
  link: string;
  phone: string;
  pronouns: string;
  zodiac: string;
  zodiacSymbol: string;
  avatarUri: string | null;
  bannerUri: string | null;
  gallery: string[];
};

export const DEFAULT_PROFILE: UserProfile = {
  displayName: 'Mc',
  bio: '',
  link: '',
  phone: '',
  pronouns: '',
  zodiac: '',
  zodiacSymbol: '',
  avatarUri: null,
  bannerUri: null,
  gallery: [],
};

export async function loadProfile(): Promise<UserProfile> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      displayName: parsed.displayName?.trim() || DEFAULT_PROFILE.displayName,
      bio: parsed.bio ?? '',
      link: parsed.link ?? '',
      phone: parsed.phone ?? '',
      pronouns: parsed.pronouns ?? '',
      zodiac: parsed.zodiac ?? '',
      zodiacSymbol: parsed.zodiacSymbol ?? '',
      avatarUri: parsed.avatarUri ?? null,
      bannerUri: parsed.bannerUri ?? null,
      gallery: Array.isArray(parsed.gallery) ? parsed.gallery.slice(0, 12) : [],
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  await SecureStore.setItemAsync(
    KEY,
    JSON.stringify({
      displayName: profile.displayName.trim() || DEFAULT_PROFILE.displayName,
      bio: profile.bio,
      link: profile.link.trim(),
      phone: profile.phone.trim(),
      pronouns: profile.pronouns.trim(),
      zodiac: profile.zodiac.trim(),
      zodiacSymbol: profile.zodiacSymbol.trim(),
      avatarUri: profile.avatarUri,
      bannerUri: profile.bannerUri,
      gallery: profile.gallery.slice(0, 12),
    }),
  );
}
