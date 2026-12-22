import { AppThemeId } from '../types/health';

export interface AppThemeMeta {
  id: AppThemeId;
  label: string;
  description: string;
  primaryHex: string;
  accentHex: string;
  canvasHex: string;
  surfaceHex: string;
  isDark: boolean;
}

export const DEFAULT_THEME_ID: AppThemeId = 'zamrud';

export const APP_THEMES: AppThemeMeta[] = [
  {
    id: 'zamrud',
    label: 'Hijau Zamrud',
    description: 'Segar, tenang, dan mudah dibaca',
    primaryHex: '#0F766E',
    accentHex: '#CCFBF1',
    canvasHex: '#F7F9FC',
    surfaceHex: '#FFFFFF',
    isDark: false,
  },
  {
    id: 'biru_langit',
    label: 'Biru Laut',
    description: 'Sejuk, bersih, dan menenangkan mata',
    primaryHex: '#1D4ED8',
    accentHex: '#DBEAFE',
    canvasHex: '#F4F8FF',
    surfaceHex: '#FFFFFF',
    isDark: false,
  },
  {
    id: 'lavender',
    label: 'Ungu Lavender',
    description: 'Lembut, hangat, dan terasa elegan',
    primaryHex: '#6D28D9',
    accentHex: '#EDE9FE',
    canvasHex: '#F8F5FF',
    surfaceHex: '#FFFFFF',
    isDark: false,
  },
  {
    id: 'terakota',
    label: 'Koral Hangat',
    description: 'Ceria, penuh semangat, dan kontras jelas',
    primaryHex: '#BE123C',
    accentHex: '#FFE4E6',
    canvasHex: '#FFF6F7',
    surfaceHex: '#FFFFFF',
    isDark: false,
  },
  {
    id: 'zaitun',
    label: 'Hijau Sage',
    description: 'Natural, lembut, dan adem di mata',
    primaryHex: '#3F6212',
    accentHex: '#ECFCCB',
    canvasHex: '#F6FAF0',
    surfaceHex: '#FFFFFF',
    isDark: false,
  },
  {
    id: 'malam',
    label: 'Mode Malam',
    description: 'Gelap lembut untuk pantau di malam hari',
    primaryHex: '#0F766E',
    accentHex: '#134E4A',
    canvasHex: '#0F172A',
    surfaceHex: '#1E293B',
    isDark: true,
  },
];

const VALID_THEME_IDS = new Set<string>(APP_THEMES.map((t) => t.id));

export function normalizeThemeId(raw?: string | null): AppThemeId {
  if (!raw) return DEFAULT_THEME_ID;
  const clean = raw.trim().toLowerCase();
  return VALID_THEME_IDS.has(clean) ? (clean as AppThemeId) : DEFAULT_THEME_ID;
}

export function getThemeMeta(themeId?: AppThemeId | string | null): AppThemeMeta {
  const valid = normalizeThemeId(themeId);
  return APP_THEMES.find((t) => t.id === valid) ?? APP_THEMES[0];
}

export function applyThemeToDocument(themeId?: AppThemeId | string | null): AppThemeMeta {
  const meta = getThemeMeta(themeId);
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', meta.id);
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', meta.isDark ? '#0F172A' : meta.primaryHex);
    }
  }
  return meta;
}
