import { ThemeId } from '../types';

export interface CountdownTheme {
  id: ThemeId;
  label: string;
  colors: readonly [string, string];
  swatch: string;
  textColor: string;
  mutedTextColor: string;
  pillBg: string;
}

export const COUNTDOWN_THEMES: Record<ThemeId, CountdownTheme> = {
  sunset: {
    id: 'sunset',
    label: 'Sunset',
    colors: ['#EE7D5C', '#C94B63'],
    swatch: '#E2645F',
    textColor: '#FFFFFF',
    mutedTextColor: 'rgba(255,255,255,0.82)',
    pillBg: 'rgba(255,255,255,0.2)',
  },
  rose: {
    id: 'rose',
    label: 'Blush',
    colors: ['#E892A2', '#BD5678'],
    swatch: '#D4738C',
    textColor: '#FFFFFF',
    mutedTextColor: 'rgba(255,255,255,0.84)',
    pillBg: 'rgba(255,255,255,0.22)',
  },
  ocean: {
    id: 'ocean',
    label: 'Coast',
    colors: ['#4BA3C7', '#295F98'],
    swatch: '#3A82B0',
    textColor: '#FFFFFF',
    mutedTextColor: 'rgba(255,255,255,0.82)',
    pillBg: 'rgba(255,255,255,0.2)',
  },
  sage: {
    id: 'sage',
    label: 'Sage',
    colors: ['#6BAA8E', '#36685C'],
    swatch: '#4F8A75',
    textColor: '#FFFFFF',
    mutedTextColor: 'rgba(255,255,255,0.84)',
    pillBg: 'rgba(255,255,255,0.2)',
  },
  lavender: {
    id: 'lavender',
    label: 'Dusk',
    colors: ['#8E82C6', '#56478B'],
    swatch: '#7265AA',
    textColor: '#FFFFFF',
    mutedTextColor: 'rgba(255,255,255,0.84)',
    pillBg: 'rgba(255,255,255,0.2)',
  },
  honey: {
    id: 'honey',
    label: 'Golden',
    colors: ['#E9A64C', '#C46C32'],
    swatch: '#D8893E',
    textColor: '#FFFFFF',
    mutedTextColor: 'rgba(255,255,255,0.86)',
    pillBg: 'rgba(255,255,255,0.22)',
  },
  berry: {
    id: 'berry',
    label: 'Plum',
    colors: ['#9B527A', '#56294F'],
    swatch: '#7B3D65',
    textColor: '#FFFFFF',
    mutedTextColor: 'rgba(255,255,255,0.82)',
    pillBg: 'rgba(255,255,255,0.2)',
  },
  midnight: {
    id: 'midnight',
    label: 'Starlight',
    colors: ['#343A5E', '#181B2E'],
    swatch: '#262B47',
    textColor: '#FFFFFF',
    mutedTextColor: 'rgba(255,255,255,0.78)',
    pillBg: 'rgba(255,255,255,0.16)',
  },
};

export const THEME_LIST: CountdownTheme[] = Object.values(COUNTDOWN_THEMES);

export const EMOJI_PRESETS = [
  '✈️',
  '❤️',
  '🏖️',
  '🎉',
  '🎵',
  '💍',
  '🍷',
  '🏔️',
  '🎂',
  '🏠',
  '🎄',
  '🌅',
  '🍝',
  '📸',
  '🌸',
  '🚗',
  '🎓',
  '✨',
  '🍿',
  '🐶',
  '🧳',
  '☕',
  '🌙',
  '💌',
];

export interface SurfacePalette {
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  accent: string;
  accentSoft: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  shadow: string;
}

export const LIGHT_PALETTE: SurfacePalette = {
  isDark: false,
  bg: '#FAF7F2',
  surface: '#FFFFFF',
  surfaceMuted: '#F2ECE3',
  border: 'rgba(31, 27, 24, 0.08)',
  text: '#1F1B18',
  textSecondary: '#6F645B',
  textTertiary: '#9B8F85',
  accent: '#D65D4F',
  accentSoft: 'rgba(214, 93, 79, 0.12)',
  danger: '#C93B3B',
  dangerSoft: 'rgba(201, 59, 59, 0.1)',
  success: '#2E8565',
  successSoft: 'rgba(46, 133, 101, 0.12)',
  shadow: '#2D2016',
};

export const DARK_PALETTE: SurfacePalette = {
  isDark: true,
  bg: '#141210',
  surface: '#1F1C19',
  surfaceMuted: '#2A2622',
  border: 'rgba(255, 245, 235, 0.09)',
  text: '#FAF5EE',
  textSecondary: '#B7ABA0',
  textTertiary: '#80746A',
  accent: '#E57A6C',
  accentSoft: 'rgba(229, 122, 108, 0.18)',
  danger: '#F06A6A',
  dangerSoft: 'rgba(240, 106, 106, 0.16)',
  success: '#55B994',
  successSoft: 'rgba(85, 185, 148, 0.18)',
  shadow: '#000000',
};
