import type { ImageSourcePropType } from 'react-native';
import type { MediaKind } from '../components/MediaViewerModal';

const rubyNotebook = require('../../assets/chat/ruby_notebook.png');
const loweProfile = require('../../assets/characters/lowe/profile.jpg');
const loweMedia01 = require('../../assets/characters/lowe/media_01.jpg');
const loweMedia02 = require('../../assets/characters/lowe/media_02.jpg');
const loweMedia03 = require('../../assets/characters/lowe/media_03.jpg');
const loweMedia04 = require('../../assets/characters/lowe/media_04.jpg');
const loweMedia05 = require('../../assets/characters/lowe/media_05.jpg');
const loweMedia06 = require('../../assets/characters/lowe/media_06.jpg');

type MediaEntry = {
  kind: MediaKind;
  source: ImageSourcePropType | number;
};

const MEDIA: Record<string, MediaEntry> = {
  ruby_notebook: { kind: 'image', source: rubyNotebook },
  lowe_media_01: { kind: 'image', source: loweMedia01 },
  lowe_media_02: { kind: 'image', source: loweMedia02 },
  lowe_media_03: { kind: 'image', source: loweMedia03 },
  lowe_media_04: { kind: 'image', source: loweMedia04 },
  lowe_media_05: { kind: 'image', source: loweMedia05 },
  lowe_media_06: { kind: 'image', source: loweMedia06 },
};

const AVATARS: Record<string, ImageSourcePropType> = {
  lowe: loweProfile,
};

export function avatarSource(avatarKey: string): ImageSourcePropType | null {
  return AVATARS[avatarKey] ?? null;
}

const AVATAR_COLORS: Record<string, [string, string]> = {
  lowe: ['#1a2838', '#0d3a4a'],
  luke: ['#2a1a18', '#4a2018'],
  olivia: ['#241828', '#3a1840'],
  scar: ['#181818', '#2e2e32'],
  ruby: ['#2a1218', '#4a1824'],
};

const BANNER_COLORS: Record<string, [string, string, string]> = {
  lowe_banner: ['#0a1620', '#123040', '#0c1c28'],
  luke_banner: ['#1a1010', '#301818', '#180c0c'],
  olivia_banner: ['#180c20', '#2a1438', '#100818'],
  scar_banner: ['#101014', '#1c1c22', '#0c0c10'],
  ruby_banner: ['#1a0c10', '#301018', '#14080c'],
};

/** @deprecated Prefer mediaEntry — kept for Image-only callers. */
export function mediaSource(key: string): ImageSourcePropType | null {
  return MEDIA[key]?.source ?? null;
}

export function mediaEntry(key: string): MediaEntry | null {
  return MEDIA[key] ?? null;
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
  luke: '+55 21-520',
  olivia: '+55 09-764',
  scar: '+55 89-155',
  ruby: '+55 44-319',
};

export function contactPhone(id: string, fallback = ''): string {
  return CONTACT_PHONES[id] ?? fallback;
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}
