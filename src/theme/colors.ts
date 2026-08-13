export type AppColors = {
  bg: string;
  bgDeep: string;
  surface: string;
  surfaceElevated: string;
  bubbleNpc: string;
  bubbleMc: string;
  bubbleChoice: string;
  text: string;
  textMuted: string;
  accent: string;
  header: string;
  inputBg: string;
  border: string;
  pink: string;
  purple: string;
  blue: string;
  cyan: string;
  lilac: string;
  success: string;
  navBg: string;
  danger: string;
};

export const darkColors: AppColors = {
  bg: '#14161a',
  bgDeep: '#0a0a0c',
  surface: '#1c1c1e',
  surfaceElevated: '#2a2a30',
  bubbleNpc: '#ffffff',
  bubbleMc: '#63C5F1',
  bubbleChoice: '#2c2c2e',
  text: '#ffffff',
  textMuted: '#8e8e93',
  accent: '#4da6ff',
  header: '#12131a',
  inputBg: '#1c1c1e',
  border: '#2a2a2e',
  pink: '#5ce1ff',
  purple: '#9b5cff',
  blue: '#4da6ff',
  cyan: '#5ce1ff',
  lilac: '#c9a0ff',
  success: '#4dff88',
  navBg: '#12131a',
  danger: '#ff5c7a',
};

/** Tema white / claro */
export const lightColors: AppColors = {
  bg: '#f2f3f5',
  bgDeep: '#ffffff',
  surface: '#ffffff',
  surfaceElevated: '#e8eaef',
  bubbleNpc: '#ffffff',
  bubbleMc: '#63C5F1',
  bubbleChoice: '#e6e8ec',
  text: '#12141a',
  textMuted: '#6b6b73',
  accent: '#2b7fff',
  header: '#ffffff',
  inputBg: '#ffffff',
  border: '#d5d7de',
  pink: '#0891b2',
  purple: '#7c4dff',
  blue: '#2b7fff',
  cyan: '#0891b2',
  lilac: '#8b5cf6',
  success: '#16a34a',
  navBg: '#ffffff',
  danger: '#dc2626',
};

/** @deprecated Prefer useAppTheme().colors — kept as dark fallback for static imports. */
export const colors = darkColors;

export function paletteFor(scheme: 'light' | 'dark'): AppColors {
  return scheme === 'light' ? lightColors : darkColors;
}
