import type { ImageSourcePropType } from 'react-native';

const rubyNotebook = require('../../assets/chat/ruby_notebook.png');

const MEDIA: Record<string, ImageSourcePropType> = {
  ruby_notebook: rubyNotebook,
};

const AVATAR_COLORS: Record<string, [string, string]> = {
  lowe: ['#1a2838', '#0d3a4a'],
  luke: ['#2a1a18', '#4a2018'],
  olivia: ['#241828', '#3a1840'],
  scar: ['#181818', '#2e2e32'],
};

const BANNER_COLORS: Record<string, [string, string, string]> = {
  lowe_banner: ['#0a1620', '#123040', '#0c1c28'],
  luke_banner: ['#1a1010', '#301818', '#180c0c'],
  olivia_banner: ['#180c20', '#2a1438', '#100818'],
  scar_banner: ['#101014', '#1c1c22', '#0c0c10'],
};

export function mediaSource(key: string): ImageSourcePropType | null {
  return MEDIA[key] ?? null;
}

export function avatarGradient(avatarKey: string): [string, string] {
  return AVATAR_COLORS[avatarKey] ?? ['#1c1c1e', '#2a2a30'];
}

export function bannerGradient(bannerKey: string): [string, string, string] {
  return BANNER_COLORS[bannerKey] ?? ['#14161a', '#1c1c22', '#0c0c10'];
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}
