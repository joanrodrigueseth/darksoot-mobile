import * as SecureStore from 'expo-secure-store';
import { PLAYER_PHONE } from '../characters/assets';

const KEY = 'darksoot_profile_v1';

export type Attraction = 'men' | 'women';
export type PlayerGender = 'man' | 'woman';

export type UserProfile = {
  displayName: string;
  bio: string;
  link: string;
  phone: string;
  pronouns: string;
  zodiac: string;
  zodiacSymbol: string;
  /** Gênero do jogador */
  gender: PlayerGender | null;
  /** Preferência de relacionamento */
  attraction: Attraction | null;
  /** Nome + gênero + atração definidos na tela inicial */
  setupComplete: boolean;
  avatarUri: string | null;
  bannerUri: string | null;
  /** Capa comprada do catálogo (tem prioridade sobre bannerUri). */
  bannerCoverId: string | null;
  gallery: string[];
};

export const DEFAULT_PROFILE: UserProfile = {
  displayName: 'Mc',
  bio: '',
  link: '',
  phone: PLAYER_PHONE,
  pronouns: '',
  zodiac: '',
  zodiacSymbol: '',
  gender: null,
  attraction: null,
  setupComplete: false,
  avatarUri: null,
  bannerUri: null,
  bannerCoverId: null,
  gallery: [],
};

function normalizePlayerPhone(raw: string | undefined): string {
  const phone = raw?.trim() ?? '';
  if (!phone) return PLAYER_PHONE;
  // Números antigos do catálogo: "+55 11 986 553"
  if (/^\+55 \d{2} \d{3} \d{3}$/.test(phone)) return PLAYER_PHONE;
  return phone;
}

export async function loadProfile(): Promise<UserProfile> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    const attraction =
      parsed.attraction === 'men' || parsed.attraction === 'women'
        ? parsed.attraction
        : null;
    const gender =
      parsed.gender === 'man' || parsed.gender === 'woman'
        ? parsed.gender
        : null;
    const phone = normalizePlayerPhone(parsed.phone);
    const profile: UserProfile = {
      displayName:
        parsed.displayName?.trim() || DEFAULT_PROFILE.displayName,
      bio: parsed.bio ?? '',
      link: parsed.link ?? '',
      phone,
      pronouns: parsed.pronouns ?? '',
      zodiac: parsed.zodiac ?? '',
      zodiacSymbol: parsed.zodiacSymbol ?? '',
      gender,
      attraction,
      setupComplete: Boolean(parsed.setupComplete && attraction && gender),
      avatarUri: parsed.avatarUri ?? null,
      bannerUri: parsed.bannerUri ?? null,
      bannerCoverId:
        typeof parsed.bannerCoverId === 'string' ? parsed.bannerCoverId : null,
      gallery: Array.isArray(parsed.gallery) ? parsed.gallery.slice(0, 12) : [],
    };
    if (phone !== (parsed.phone?.trim() ?? '')) {
      void saveProfile(profile);
    }
    return profile;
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
      gender: profile.gender,
      attraction: profile.attraction,
      setupComplete: profile.setupComplete,
      avatarUri: profile.avatarUri,
      bannerUri: profile.bannerUri,
      bannerCoverId: profile.bannerCoverId,
      gallery: profile.gallery.slice(0, 12),
    }),
  );
}

export async function needsPlayerSetup(): Promise<boolean> {
  const p = await loadProfile();
  return !p.setupComplete;
}
