/**
 * Hit Clash — Design Tokens (constantes TypeScript).
 * Espelha exatamente as variáveis definidas em `./tokens.css`.
 */
export const colors = {
  bgBase: '#0B0B0F',
  bgSurface: '#17171F',
  bgSurfaceElevated: '#21212C',
  bgGlass: 'rgba(11, 11, 15, 0.72)',
  borderSubtle: 'rgba(255, 255, 255, 0.09)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  textPrimary: '#FFFFFF',
  textSecondary: '#B3B3C0',
  textMuted: '#8A8A99',
  accent: '#1ED760',
  accentHover: '#25E86A',
  accentRed: '#FF3B5C',
  accentGold: '#F5C542',
  cardFrameArtist: '#1ED760',
  cardFrameAlbum: '#F5C542',
  cardFrameTrack: '#7C8CFF',
} as const;

export const typography = {
  fontDisplay: "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif",
  fontBody: "'Inter', system-ui, -apple-system, sans-serif",
  size: {
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.375rem',
    '2xl': '1.75rem',
    '3xl': '2.25rem',
  },
} as const;

export const spacing = {
  1: '0.25rem',
  2: '0.5rem',
  3: '0.75rem',
  4: '1rem',
  5: '1.5rem',
  6: '2rem',
  8: '3rem',
} as const;

export const radii = {
  sm: '0.5rem',
  md: '0.75rem',
  lg: '1rem',
  xl: '1.25rem',
  full: '9999px',
} as const;

export const motion = {
  durationPressMs: 140,
  durationFastMs: 180,
  durationNormalMs: 240,
  durationRevealMs: 300,
  easeOut: 'cubic-bezier(0.23, 1, 0.32, 1)',
  easeInOut: 'cubic-bezier(0.77, 0, 0.175, 1)',
  easeDrawer: 'cubic-bezier(0.32, 0.72, 0, 1)',
  easeStandard: 'cubic-bezier(0.23, 1, 0.32, 1)',
} as const;

export const accessibility = {
  touchTargetMinPx: 44,
} as const;

export const tokens = {
  colors,
  typography,
  spacing,
  radii,
  motion,
  accessibility,
} as const;

export type DesignTokens = typeof tokens;
