import type { ImageSourcePropType } from 'react-native';
import type { MediaKind } from '../components/MediaViewerModal';
import { applyPlayerDdi } from '../i18n/callingCode';

const rubyNotebook = require('../../assets/chat/ruby_notebook.png');
const loweProfile = require('../../assets/characters/lowe/profile.jpg');
const loweMedia01 = require('../../assets/characters/lowe/media_01.jpg');
const loweMedia02 = require('../../assets/characters/lowe/media_02.mp4');
const loweMedia02Cover = require('../../assets/characters/lowe/media_02_cover.jpg');
const loweMedia03 = require('../../assets/characters/lowe/media_03.jpg');
const loweMedia04 = require('../../assets/characters/lowe/media_04.jpg');
const loweMedia05 = require('../../assets/characters/lowe/media_05.jpg');
const loweMedia06 = require('../../assets/characters/lowe/media_06.jpg');
const loweMedia07 = require('../../assets/characters/lowe/media_07.jpg');
const loweMedia08 = require('../../assets/characters/lowe/media_08.jpg');
const loweMedia09 = require('../../assets/characters/lowe/media_09.mp4');
const loweMedia09Cover = require('../../assets/characters/lowe/media_09_cover.jpg');
const loweMedia10 = require('../../assets/characters/lowe/media_10.mp4');
const loweMedia10Cover = require('../../assets/characters/lowe/media_10_cover.jpg');
const loweMedia11 = require('../../assets/characters/lowe/media_11.jpg');
const loweMedia12 = require('../../assets/characters/lowe/media_12.jpg');
const loweMedia13 = require('../../assets/characters/lowe/media_13.mp4');
const loweMedia13Cover = require('../../assets/characters/lowe/media_13_cover.jpg');
const loweMedia14 = require('../../assets/characters/lowe/media_14.jpg');
const loweMedia15 = require('../../assets/characters/lowe/media_15.jpg');
const livProfile = require('../../assets/characters/liv/profile.jpg');
const livMedia01 = require('../../assets/characters/liv/media_01.mp4');
const livMedia01Cover = require('../../assets/characters/liv/media_01_cover.jpg');
const livMedia02 = require('../../assets/characters/liv/media_02.jpg');
const livMedia03 = require('../../assets/characters/liv/media_03.jpg');
const livMedia04 = require('../../assets/characters/liv/media_04.jpg');
const livMedia05 = require('../../assets/characters/liv/media_05.mp4');
const livMedia05Cover = require('../../assets/characters/liv/media_05_cover.jpg');
const livMedia06 = require('../../assets/characters/liv/media_06.jpg');
const livMedia07 = require('../../assets/characters/liv/media_07.jpg');
const livMedia08 = require('../../assets/characters/liv/media_08.jpg');
const livMedia09 = require('../../assets/characters/liv/media_09.jpg');
const livMedia10 = require('../../assets/characters/liv/media_10.mp4');
const livMedia10Cover = require('../../assets/characters/liv/media_10_cover.jpg');
const livMedia11 = require('../../assets/characters/liv/media_11.jpg');
const livMedia12 = require('../../assets/characters/liv/media_12.jpg');
const livMedia13 = require('../../assets/characters/liv/media_13.jpg');
const livMedia14 = require('../../assets/characters/liv/media_14.jpg');

type MediaEntry = {
  kind: MediaKind;
  source: ImageSourcePropType | number;
  poster?: ImageSourcePropType;
};

const MEDIA: Record<string, MediaEntry> = {
  ruby_notebook: { kind: 'image', source: rubyNotebook },
  lowe_media_01: { kind: 'image', source: loweMedia01 },
  lowe_media_02: { kind: 'video', source: loweMedia02, poster: loweMedia02Cover },
  lowe_media_03: { kind: 'image', source: loweMedia03 },
  lowe_media_04: { kind: 'image', source: loweMedia04 },
  lowe_media_05: { kind: 'image', source: loweMedia05 },
  lowe_media_06: { kind: 'image', source: loweMedia06 },
  lowe_media_07: { kind: 'image', source: loweMedia07 },
  lowe_media_08: { kind: 'image', source: loweMedia08 },
  lowe_media_09: { kind: 'video', source: loweMedia09, poster: loweMedia09Cover },
  lowe_media_10: { kind: 'video', source: loweMedia10, poster: loweMedia10Cover },
  lowe_media_11: { kind: 'image', source: loweMedia11 },
  lowe_media_12: { kind: 'image', source: loweMedia12 },
  lowe_media_13: { kind: 'video', source: loweMedia13, poster: loweMedia13Cover },
  lowe_media_14: { kind: 'image', source: loweMedia14 },
  lowe_media_15: { kind: 'image', source: loweMedia15 },
  liv_media_01: { kind: 'video', source: livMedia01, poster: livMedia01Cover },
  liv_media_02: { kind: 'image', source: livMedia02 },
  liv_media_03: { kind: 'image', source: livMedia03 },
  liv_media_04: { kind: 'image', source: livMedia04 },
  liv_media_05: { kind: 'video', source: livMedia05, poster: livMedia05Cover },
  liv_media_06: { kind: 'image', source: livMedia06 },
  liv_media_07: { kind: 'image', source: livMedia07 },
  liv_media_08: { kind: 'image', source: livMedia08 },
  liv_media_09: { kind: 'image', source: livMedia09 },
  liv_media_10: { kind: 'video', source: livMedia10, poster: livMedia10Cover },
  liv_media_11: { kind: 'image', source: livMedia11 },
  liv_media_12: { kind: 'image', source: livMedia12 },
  liv_media_13: { kind: 'image', source: livMedia13 },
  liv_media_14: { kind: 'image', source: livMedia14 },
};

/** Galeria do Lowe: 15 (topo) → 1 (base). */
export const LOWE_MEDIA_KEYS = [
  'lowe_media_15',
  'lowe_media_14',
  'lowe_media_13',
  'lowe_media_12',
  'lowe_media_11',
  'lowe_media_10',
  'lowe_media_09',
  'lowe_media_08',
  'lowe_media_07',
  'lowe_media_06',
  'lowe_media_05',
  'lowe_media_04',
  'lowe_media_03',
  'lowe_media_02',
  'lowe_media_01',
] as const;

/** Galeria da Liv: 14 (topo) → 1 (base). */
export const LIV_MEDIA_KEYS = [
  'liv_media_14',
  'liv_media_13',
  'liv_media_12',
  'liv_media_11',
  'liv_media_10',
  'liv_media_09',
  'liv_media_08',
  'liv_media_07',
  'liv_media_06',
  'liv_media_05',
  'liv_media_04',
  'liv_media_03',
  'liv_media_02',
  'liv_media_01',
] as const;

export const CONTACT_MEDIA_KEYS: Record<string, readonly string[]> = {
  lowe: LOWE_MEDIA_KEYS,
  liv: LIV_MEDIA_KEYS,
};

export const CONTACT_BANNER_KEYS: Record<string, string> = {
  lowe: 'cover_20',
  liv: 'cover_15',
};

const AVATARS: Record<string, ImageSourcePropType> = {
  lowe: loweProfile,
  liv: livProfile,
};

export function avatarSource(avatarKey: string): ImageSourcePropType | null {
  return AVATARS[avatarKey] ?? null;
}

const AVATAR_COLORS: Record<string, [string, string]> = {
  lowe: ['#1a2838', '#0d3a4a'],
  liv: ['#2a1820', '#4a2838'],
  luke: ['#2a1a18', '#4a2018'],
  olivia: ['#241828', '#3a1840'],
  scar: ['#181818', '#2e2e32'],
  ruby: ['#2a1218', '#4a1824'],
};

const BANNER_COLORS: Record<string, [string, string, string]> = {
  lowe_banner: ['#0a1620', '#123040', '#0c1c28'],
  liv_banner: ['#1a1014', '#3a2030', '#140c10'],
  luke_banner: ['#1a1010', '#301818', '#180c0c'],
  olivia_banner: ['#180c20', '#2a1438', '#100818'],
  scar_banner: ['#101014', '#1c1c22', '#0c0c10'],
  ruby_banner: ['#1a0c10', '#301018', '#14080c'],
};

/** @deprecated Prefer mediaEntry — kept for Image-only callers. */
export function mediaSource(key: string): ImageSourcePropType | null {
  const entry = MEDIA[key];
  if (!entry || entry.kind !== 'image') return null;
  return entry.source as ImageSourcePropType;
}

export function mediaEntry(key: string): MediaEntry | null {
  return MEDIA[key] ?? null;
}

export function mediaThumb(key: string): ImageSourcePropType | null {
  const entry = MEDIA[key];
  if (!entry) return null;
  if (entry.kind === 'video') return entry.poster ?? null;
  return entry.source as ImageSourcePropType;
}

export function avatarGradient(avatarKey: string): [string, string] {
  return AVATAR_COLORS[avatarKey] ?? ['#1c1c1e', '#2a2a30'];
}

export function bannerGradient(bannerKey: string): [string, string, string] {
  return BANNER_COLORS[bannerKey] ?? ['#14161a', '#1c1c22', '#0c0c10'];
}

export const PLAYER_PHONE = '+55 67-273';

export const CONTACT_PHONES: Record<string, string> = {
  lowe: '+55 78-097',
  liv: '+55 32-618',
  luke: '+55 21-520',
  olivia: '+55 09-764',
  scar: '+55 89-155',
  ruby: '+55 44-319',
};

export function contactPhone(id: string, fallback = ''): string {
  const raw = CONTACT_PHONES[id] ?? fallback;
  return raw ? applyPlayerDdi(raw) : raw;
}

export function playerPhone(stored?: string | null): string {
  return applyPlayerDdi(stored?.trim() || PLAYER_PHONE);
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}
