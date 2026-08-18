import { getLang, t } from './index';
import { storyTable } from './story';
import type { AppLang } from './locale';
import type { UiKey } from './ui';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function canonicalize(text: string, playerName?: string): string {
  let out = text.trim();
  if (playerName?.trim()) {
    out = out.replace(
      new RegExp(`\\b${escapeRegExp(playerName.trim())}\\b`, 'g'),
      'Mc',
    );
  }
  return out.replace(/\bMC\b/g, 'Mc');
}

function applyName(text: string, playerName?: string): string {
  if (!playerName?.trim()) return text;
  return text.replace(/\bMc\b/g, playerName.trim()).replace(/\bMC\b/g, playerName.trim());
}

let cachedPlayerName = '';

export function setStoryPlayerName(name: string) {
  cachedPlayerName = name.trim();
}

export function getStoryPlayerName(): string {
  return cachedPlayerName;
}

export function translateStory(
  text: string | undefined | null,
  playerName?: string,
  lang: AppLang = getLang(),
): string {
  if (!text) return '';
  if (lang === 'pt') return text;
  const table = storyTable(lang);
  if (!table) return text;
  const who = playerName?.trim() || cachedPlayerName;
  const key = canonicalize(text, who);
  const hit = table[key];
  if (hit) return applyName(hit, who);
  return text;
}

const STATUS_KEYS: Record<string, UiKey> = {
  'Online agora': 'status.online',
  Offline: 'status.offline',
  Desaparecida: 'status.missing',
};

const ZODIAC_KEYS: Record<string, UiKey> = {
  Áries: 'zodiac.aries',
  Touro: 'zodiac.taurus',
  Gêmeos: 'zodiac.gemini',
  Câncer: 'zodiac.cancer',
  Leão: 'zodiac.leo',
  Virgem: 'zodiac.virgo',
  Libra: 'zodiac.libra',
  Escorpião: 'zodiac.scorpio',
  Sagitário: 'zodiac.sagittarius',
  Capricórnio: 'zodiac.capricorn',
  Aquário: 'zodiac.aquarius',
  Peixes: 'zodiac.pisces',
};

const PRONOUN_KEYS: Record<string, UiKey> = {
  'She / Her': 'pronoun.sheHer',
  'He / Him': 'pronoun.heHim',
  'They / Them': 'pronoun.theyThem',
  'She / They': 'pronoun.sheThey',
  'He / They': 'pronoun.heThey',
  Any: 'pronoun.any',
  'Ask me': 'pronoun.ask',
};

const BIO_KEYS: Record<string, UiKey> = {
  '?': 'bio.lowe',
  'Irmão da Ruby. Se você sabe de alguma coisa… me fala.': 'bio.lowe',
  'Leia para uma criança 💖📖': 'bio.liv',
  'Perfil bloqueado por enquanto.': 'bio.locked',
  'Desaparecida. Último contato: o caderno e o pendrive.': 'bio.ruby',
};

export function isContactOnline(status?: string | null): boolean {
  if (!status) return false;
  return (
    status === 'Online agora' ||
    status === 'digitando...' ||
    status === 'typing...' ||
    status === 'escribiendo...'
  );
}

export function translateStatus(status?: string | null): string {
  if (!status) return '';
  if (status === 'digitando...' || status === 'typing...' || status === 'escribiendo...') {
    return t('chat.typing');
  }
  const key = STATUS_KEYS[status];
  return key ? t(key) : status;
}

export function translateZodiac(zodiac?: string | null): string {
  if (!zodiac) return '';
  const key = ZODIAC_KEYS[zodiac];
  return key ? t(key) : zodiac;
}

export function translatePronouns(pronouns?: string | null): string {
  if (!pronouns) return '';
  const key = PRONOUN_KEYS[pronouns];
  return key ? t(key) : pronouns;
}

export function translateBio(bio?: string | null): string {
  if (!bio) return '';
  const key = BIO_KEYS[bio];
  return key ? t(key) : bio;
}

export function translatePreview(
  text: string | undefined | null,
  playerName?: string,
): string {
  if (!text) return '';
  if (text === '📷 Foto' || text === '📷 Photo' || text === '📷 Foto') {
    return t('chat.photo');
  }
  if (
    text === 'digitando...' ||
    text === 'typing...' ||
    text === 'escribiendo...'
  ) {
    return t('chat.typing');
  }
  return translateStory(text, playerName);
}
