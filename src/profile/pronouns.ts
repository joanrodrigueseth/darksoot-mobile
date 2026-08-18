import type { UiKey } from '../i18n/ui';

export type PronounOption = {
  id: string;
  value: string;
  icon: 'female' | 'male' | 'male-female' | 'people-outline' | 'help-circle-outline';
  labelKey: UiKey;
};

export const PRONOUN_OPTIONS: PronounOption[] = [
  {
    id: 'she_her',
    value: 'She / Her',
    icon: 'female',
    labelKey: 'pronoun.sheHer',
  },
  {
    id: 'he_him',
    value: 'He / Him',
    icon: 'male',
    labelKey: 'pronoun.heHim',
  },
];

export const PRONOUN_OFF = {
  id: 'off',
  value: '',
  labelKey: 'zodiac.off' as const,
};

export function findPronoun(value: string): PronounOption | null {
  const v = value.trim();
  if (!v) return null;
  return (
    PRONOUN_OPTIONS.find((p) => p.value === v) ??
    PRONOUN_OPTIONS.find((p) => p.value.toLowerCase() === v.toLowerCase()) ??
    null
  );
}
