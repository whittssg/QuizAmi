import type { AmbientEffect, BgStyle, ThemeId } from '@/types';

export type SoundPack = 'classic' | 'festive' | 'retro' | 'spooky';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  description: string;
  category: 'Core' | 'Seasonal';
  isDark: boolean;
  /** Preview swatch colors [bg, card, primary, accentSoft]. */
  swatch: [string, string, string, string];
  defaultAmbient: AmbientEffect;
  soundPack: SoundPack;
}

export const DEFAULT_THEME_ID: ThemeId = 'indigo-light';

export const THEMES: ThemeMeta[] = [
  {
    id: 'indigo-light',
    name: 'Indigo',
    description: 'Clean bright blue-violet',
    category: 'Core',
    isDark: false,
    swatch: ['#f6f7fc', '#ebeefc', '#4338ca', '#e0e7ff'],
    defaultAmbient: 'none',
    soundPack: 'classic',
  },
  {
    id: 'slate-dark',
    name: 'Slate Dark',
    description: 'Crisp dark mode for screens',
    category: 'Core',
    isDark: true,
    swatch: ['#0f172a', '#1e293b', '#818cf8', '#312e81'],
    defaultAmbient: 'none',
    soundPack: 'classic',
  },
  {
    id: 'olive-light',
    name: 'Olive',
    description: 'Original QuizAmi earth tones',
    category: 'Core',
    isDark: false,
    swatch: ['#fafcf6', '#eff1e7', '#273918', '#dfe9c1'],
    defaultAmbient: 'none',
    soundPack: 'classic',
  },
  {
    id: 'sunset',
    name: 'Sunset',
    description: 'Warm coral & amber',
    category: 'Core',
    isDark: false,
    swatch: ['#fff8f4', '#ffefe6', '#c2410c', '#fed7aa'],
    defaultAmbient: 'none',
    soundPack: 'classic',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    description: 'Fresh teal & mint',
    category: 'Core',
    isDark: false,
    swatch: ['#f4fbf8', '#e6f4ee', '#047857', '#a7f3d0'],
    defaultAmbient: 'none',
    soundPack: 'classic',
  },
  {
    id: 'ocean',
    name: 'Ocean',
    description: 'Deep navy & aqua',
    category: 'Core',
    isDark: true,
    swatch: ['#071b2e', '#0f2c47', '#38bdf8', '#164e63'],
    defaultAmbient: 'sparkles',
    soundPack: 'classic',
  },
  {
    id: 'christmas',
    name: 'Christmas',
    description: 'Evergreen, gold & crimson',
    category: 'Seasonal',
    isDark: true,
    swatch: ['#0d261c', '#163b2c', '#d94848', '#2a5a44'],
    defaultAmbient: 'snow',
    soundPack: 'festive',
  },
  {
    id: 'halloween',
    name: 'Halloween',
    description: 'Charcoal plum & pumpkin',
    category: 'Seasonal',
    isDark: true,
    swatch: ['#171022', '#261a38', '#f97316', '#4c1d45'],
    defaultAmbient: 'embers',
    soundPack: 'spooky',
  },
  {
    id: 'neon',
    name: 'Party Neon',
    description: 'Electric magenta & cyan',
    category: 'Seasonal',
    isDark: true,
    swatch: ['#120a24', '#1f133d', '#ec4899', '#3b0764'],
    defaultAmbient: 'sparkles',
    soundPack: 'retro',
  },
  {
    id: 'retro',
    name: 'Retro',
    description: 'Warm paper & bold colors',
    category: 'Seasonal',
    isDark: false,
    swatch: ['#fdf6e3', '#f5e8c7', '#b45309', '#fde68a'],
    defaultAmbient: 'none',
    soundPack: 'retro',
  },
];

export const BG_STYLES: Array<{ id: BgStyle; label: string }> = [
  { id: 'solid', label: 'Solid' },
  { id: 'gradient', label: 'Gradient' },
  { id: 'dots', label: 'Dots' },
  { id: 'grid', label: 'Grid' },
];

export const AMBIENT_EFFECTS: Array<{ id: AmbientEffect; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'snow', label: 'Snow' },
  { id: 'sparkles', label: 'Sparkles' },
  { id: 'embers', label: 'Embers' },
];

export function getThemeMeta(id?: string | null): ThemeMeta {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
