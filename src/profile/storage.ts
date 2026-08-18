import * as SecureStore from 'expo-secure-store';
import { PLAYER_PHONE, playerPhone } from '../characters/assets';

const KEY = 'darksoot_profile_v1';

export type Attraction = 'men' | 'women';
export type PlayerGender = 'man' | 'woman';

export const MAX_PROFILE_LINKS = 3;

export type UserProfile = {
  displayName: string;
  bio: string;
  /** Até 3 links públicos. */
  links: string[];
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
  links: [],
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

export function sanitizeLinks(raw: unknown, fallback = ''): string[] {
  const fromArray = Array.isArray(raw)
    ? raw.map((item) => String(item ?? '').trim())
    : [];
  const legacy = fallback.trim();
  const merged = fromArray.length > 0 ? fromArray : legacy ? [legacy] : [];
  return merged.filter(Boolean).slice(0, MAX_PROFILE_LINKS);
}

function normalizePlayerPhone(raw: string | undefined): string {
  const phone = raw?.trim() ?? '';
  if (!phone) return playerPhone();
  // Números antigos do catálogo: "+55 11 986 553"
  if (/^\+\d{1,3} \d{2} \d{3} \d{3}$/.test(phone)) return playerPhone();
  return playerPhone(phone);
}

export async function loadProfile(): Promise<UserProfile> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return { ...DEFAULT_PROFILE, phone: playerPhone() };
    const parsed = JSON.parse(raw) as Partial<UserProfile> & {
      link?: string;
    };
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
      links: sanitizeLinks(parsed.links, parsed.link ?? ''),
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
    return { ...DEFAULT_PROFILE, phone: playerPhone() };
  }
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  await SecureStore.setItemAsync(
    KEY,
    JSON.stringify({
      displayName: profile.displayName.trim() || DEFAULT_PROFILE.displayName,
      bio: profile.bio,
      links: (profile.links ?? [])
        .map((item) => String(item ?? '').trim())
        .slice(0, MAX_PROFILE_LINKS),
      phone: normalizePlayerPhone(profile.phone),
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
