import type { ImageSourcePropType } from 'react-native';

export type ChatThemeId =
  | 'default'
  | 'alpine_peak'
  | 'blood_moon'
  | 'bokeh'
  | 'coquette_pink'
  | 'cosmic_nebula'
  | 'dark_sky'
  | 'deep_galaxy'
  | 'golden_canyon'
  | 'golden_mist'
  | 'misty_forest'
  | 'monochrome_orizon'
  | 'sunset_city'
  | 'night_trail'
  | 'pink_sunset'
  | 'rainy_neon'
  | 'stargazers'
  | 'starlight_meadow'
  | 'twilight_wish'
  | 'urban_fog'
  | 'winter_pine';

export type ChatTheme = {
  id: ChatThemeId;
  name: string;
  priceGems: number;
  /** Papel de parede (null = fundo padrão do app) */
  wallpaper: ImageSourcePropType | null;
  /** Bolha do contato (remetente / recebida) */
  npcBubble: string;
  /** Bolha do jogador (destinatário / enviada) */
  mcBubble: string;
  npcText: string;
  mcText: string;
};

const PRICE = 30;
const DARK = '#1a1a1c';
const LIGHT = '#ffffff';

export const CHAT_THEMES: ChatTheme[] = [
  {
    id: 'default',
    name: 'Padrão',
    priceGems: 0,
    wallpaper: null,
    npcBubble: '#ffffff',
    mcBubble: '#63C5F1',
    npcText: '#1a1a1a',
    mcText: LIGHT,
  },
  {
    id: 'alpine_peak',
    name: 'Alpine Peak',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/alpine peak.jpg'),
    npcBubble: '#C8C8CC',
    mcBubble: '#556B2F',
    npcText: DARK,
    mcText: LIGHT,
  },
  {
    id: 'blood_moon',
    name: 'Blood Moon',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/blood moon.jpg'),
    npcBubble: '#722F37',
    mcBubble: '#2C2C2E',
    npcText: LIGHT,
    mcText: LIGHT,
  },
  {
    id: 'bokeh',
    name: 'Bokeh',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/bokeh.jpg'),
    npcBubble: '#C9A0FF',
    mcBubble: '#E8D5B7',
    npcText: DARK,
    mcText: DARK,
  },
  {
    id: 'coquette_pink',
    name: 'Coquette Pink',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/coquette pink.png'),
    npcBubble: '#F8C8DC',
    mcBubble: '#E8D5B7',
    npcText: DARK,
    mcText: DARK,
  },
  {
    id: 'cosmic_nebula',
    name: 'Cosmic Nebula',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/cosmic nebula.jpg'),
    npcBubble: '#2E1065',
    mcBubble: '#C9A0FF',
    npcText: LIGHT,
    mcText: DARK,
  },
  {
    id: 'dark_sky',
    name: 'Dark Sky',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/dark sky.jpg'),
    npcBubble: '#0B1D36',
    mcBubble: '#2E1065',
    npcText: LIGHT,
    mcText: LIGHT,
  },
  {
    id: 'deep_galaxy',
    name: 'Deep Galaxy',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/deep galaxy.jpg'),
    npcBubble: '#C9A0FF',
    mcBubble: '#E091A8',
    npcText: DARK,
    mcText: DARK,
  },
  {
    id: 'golden_canyon',
    name: 'Golden Canyon',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/golden canyon.jpg'),
    npcBubble: '#C4A484',
    mcBubble: '#1B4332',
    npcText: DARK,
    mcText: LIGHT,
  },
  {
    id: 'golden_mist',
    name: 'Golden Mist',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/golden mist.jpg'),
    npcBubble: '#E07A3D',
    mcBubble: '#E8D5B7',
    npcText: LIGHT,
    mcText: DARK,
  },
  {
    id: 'misty_forest',
    name: 'Misty Forest',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/misty forest.jpg'),
    npcBubble: '#C4A484',
    mcBubble: '#E8D5B7',
    npcText: DARK,
    mcText: DARK,
  },
  {
    id: 'monochrome_orizon',
    name: 'Monochrome Orizon',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/monochrome orizon.jpg'),
    npcBubble: '#8E8E93',
    mcBubble: '#E8D5B7',
    npcText: LIGHT,
    mcText: DARK,
  },
  {
    id: 'sunset_city',
    name: 'Sunset City',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/sunset city.jpg'),
    npcBubble: '#E07A3D',
    mcBubble: '#8E8E93',
    npcText: LIGHT,
    mcText: LIGHT,
  },
  {
    id: 'night_trail',
    name: 'Night Trail',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/night trail.jpg'),
    npcBubble: '#C4A484',
    mcBubble: '#5B7C99',
    npcText: DARK,
    mcText: LIGHT,
  },
  {
    id: 'pink_sunset',
    name: 'Pink Sunset',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/pink sunset.jpg'),
    npcBubble: '#F5B5C8',
    mcBubble: '#C9A0FF',
    npcText: DARK,
    mcText: DARK,
  },
  {
    id: 'rainy_neon',
    name: 'Rainy Neon',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/rainy neon.jpg'),
    npcBubble: '#7EB6FF',
    mcBubble: '#0B1D36',
    npcText: DARK,
    mcText: LIGHT,
  },
  {
    id: 'stargazers',
    name: 'Stargazers',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/stargazers.jpg'),
    npcBubble: '#C8C8CC',
    mcBubble: '#E8D5B7',
    npcText: DARK,
    mcText: DARK,
  },
  {
    id: 'starlight_meadow',
    name: 'Starlight Meadow',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/starlight meadow.jpg'),
    npcBubble: '#7B2CBF',
    mcBubble: '#2C2C2E',
    npcText: LIGHT,
    mcText: LIGHT,
  },
  {
    id: 'twilight_wish',
    name: 'Twilight Wish',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/twilight wish.jpg'),
    npcBubble: '#FF4D9A',
    mcBubble: '#722F37',
    npcText: LIGHT,
    mcText: LIGHT,
  },
  {
    id: 'urban_fog',
    name: 'Urban Fog',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/urban fog.jpg'),
    npcBubble: '#8E8E93',
    mcBubble: '#7EB6FF',
    npcText: LIGHT,
    mcText: DARK,
  },
  {
    id: 'winter_pine',
    name: 'Winter Pine',
    priceGems: PRICE,
    wallpaper: require('../../assets/themes/winter pine.jpg'),
    npcBubble: '#E8D5B7',
    mcBubble: '#C8C8CC',
    npcText: DARK,
    mcText: DARK,
  },
];

export function getChatTheme(id: ChatThemeId | string | null | undefined): ChatTheme {
  return CHAT_THEMES.find((t) => t.id === id) ?? CHAT_THEMES[0];
}

export const PAID_CHAT_THEMES = CHAT_THEMES.filter((t) => t.id !== 'default');
