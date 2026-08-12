import type { ColorId, SpecialType } from '../game/match3';
import { COLOR_NAMES } from '../game/match3';

const simple = {
  pink: require('../../assets/gems/simple_pink.png'),
  blue: require('../../assets/gems/simple_blue.png'),
  purple: require('../../assets/gems/simple_purple.png'),
  orange: require('../../assets/gems/simple_orange.png'),
  green: require('../../assets/gems/simple_green.png'),
} as const;

const hline = {
  pink: require('../../assets/gems/hline_pink.png'),
  blue: require('../../assets/gems/hline_blue.png'),
  purple: require('../../assets/gems/hline_purple.png'),
  orange: require('../../assets/gems/hline_orange.png'),
  green: require('../../assets/gems/hline_green.png'),
} as const;

const vline = {
  pink: require('../../assets/gems/vline_pink.png'),
  blue: require('../../assets/gems/vline_blue.png'),
  purple: require('../../assets/gems/vline_purple.png'),
  orange: require('../../assets/gems/vline_orange.png'),
  green: require('../../assets/gems/vline_green.png'),
} as const;

const bomb = {
  pink: require('../../assets/gems/bomb_pink.png'),
  blue: require('../../assets/gems/bomb_blue.png'),
  purple: require('../../assets/gems/bomb_purple.png'),
  orange: require('../../assets/gems/bomb_orange.png'),
  green: require('../../assets/gems/bomb_green.png'),
} as const;

const lightning = {
  pink: require('../../assets/gems/lightning_pink.png'),
  blue: require('../../assets/gems/lightning_blue.png'),
  purple: require('../../assets/gems/lightning_purple.png'),
  orange: require('../../assets/gems/lightning_orange.png'),
  green: require('../../assets/gems/lightning_green.png'),
} as const;

const rocket = require('../../assets/gems/rocket.png');

type ColorName = keyof typeof simple;

export function gemSource(color: ColorId, special: SpecialType) {
  if (special === 'rocket') return rocket;
  const name = COLOR_NAMES[color] as ColorName;
  switch (special) {
    case 'hline':
      return hline[name];
    case 'vline':
      return vline[name];
    case 'bomb':
      return bomb[name];
    case 'lightning':
      return lightning[name];
    default:
      return simple[name];
  }
}
