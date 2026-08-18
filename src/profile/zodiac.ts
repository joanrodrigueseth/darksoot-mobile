import type { UiKey } from '../i18n/ui';

export type ZodiacSign = {
  id: string;
  namePt: string;
  symbol: string;
  labelKey: UiKey;
};

/** Ordem do zodíaco, com nomes em PT (valor salvo no perfil). */
export const ZODIAC_SIGNS: ZodiacSign[] = [
  { id: 'aries', namePt: 'Áries', symbol: '♈', labelKey: 'zodiac.aries' },
  { id: 'taurus', namePt: 'Touro', symbol: '♉', labelKey: 'zodiac.taurus' },
  { id: 'gemini', namePt: 'Gêmeos', symbol: '♊', labelKey: 'zodiac.gemini' },
  { id: 'cancer', namePt: 'Câncer', symbol: '♋', labelKey: 'zodiac.cancer' },
  { id: 'leo', namePt: 'Leão', symbol: '♌', labelKey: 'zodiac.leo' },
  { id: 'virgo', namePt: 'Virgem', symbol: '♍', labelKey: 'zodiac.virgo' },
  { id: 'libra', namePt: 'Libra', symbol: '♎', labelKey: 'zodiac.libra' },
  { id: 'scorpio', namePt: 'Escorpião', symbol: '♏', labelKey: 'zodiac.scorpio' },
  {
    id: 'sagittarius',
    namePt: 'Sagitário',
    symbol: '♐',
    labelKey: 'zodiac.sagittarius',
  },
  {
    id: 'capricorn',
    namePt: 'Capricórnio',
    symbol: '♑',
    labelKey: 'zodiac.capricorn',
  },
  { id: 'aquarius', namePt: 'Aquário', symbol: '♒', labelKey: 'zodiac.aquarius' },
  { id: 'pisces', namePt: 'Peixes', symbol: '♓', labelKey: 'zodiac.pisces' },
];

export const ZODIAC_OFF = {
  id: 'off',
  namePt: '',
  symbol: '',
  labelKey: 'zodiac.off' as const,
};

export function findZodiacSign(
  name: string,
  symbol?: string,
): ZodiacSign | null {
  const n = name.trim();
  const s = symbol?.trim() ?? '';
  if (!n && !s) return null;
  return (
    ZODIAC_SIGNS.find((z) => z.namePt === n) ??
    ZODIAC_SIGNS.find((z) => z.symbol === s) ??
    null
  );
}
