// MindTrack AI — Official Brand Palette
export const BRAND = {
  iceSilver: '#DDE3E8',
  deepAubergine: '#3A0F34',
  marigold: '#EAAA00',
  white: '#FFFFFF',
  mutedGrey: '#737780',
};

// Derived harmonious tints & shades strictly rooted in the brand palette
export const LIGHT_THEME = {
  isDark: false,
  background: BRAND.iceSilver, // #DDE3E8
  surface: BRAND.white, // #FFFFFF
  surfaceElevated: BRAND.white,
  surfaceMuted: '#EBF0F4', // Soft tint of Ice Silver
  surfaceTint: 'rgba(58, 15, 52, 0.06)',
  primary: BRAND.deepAubergine, // #3A0F34
  primaryDark: '#260922',
  primarySoft: 'rgba(58, 15, 52, 0.10)',
  primaryBorder: 'rgba(58, 15, 52, 0.14)',
  accent: BRAND.marigold, // #EAAA00
  accentSoft: 'rgba(234, 170, 0, 0.16)',
  accentDark: '#C28C00',
  text: BRAND.deepAubergine,
  textBody: '#2D1A2B',
  textSecondary: BRAND.mutedGrey, // #737780
  textOnPrimary: BRAND.white,
  textOnAccent: BRAND.deepAubergine,
  border: 'rgba(58, 15, 52, 0.10)',
  borderStrong: 'rgba(58, 15, 52, 0.22)',
  divider: 'rgba(115, 119, 128, 0.20)',
  error: '#B3261E',
  errorSoft: 'rgba(179, 38, 30, 0.10)',
  success: '#2E7D5B',
  successSoft: 'rgba(46, 125, 91, 0.12)',
  shadow: '#3A0F34',
  tabBarBg: BRAND.white,
  statusBarStyle: 'dark',
};

export const DARK_THEME = {
  isDark: true,
  background: '#1B0718', // Deep Aubergine night canvas
  surface: '#2A0C26',
  surfaceElevated: '#351030',
  surfaceMuted: '#240A20',
  surfaceTint: 'rgba(221, 227, 232, 0.08)',
  primary: BRAND.marigold,
  primaryDark: '#C28C00',
  primarySoft: 'rgba(234, 170, 0, 0.16)',
  primaryBorder: 'rgba(221, 227, 232, 0.14)',
  accent: BRAND.marigold,
  accentSoft: 'rgba(234, 170, 0, 0.20)',
  accentDark: '#C28C00',
  text: BRAND.white,
  textBody: BRAND.iceSilver,
  textSecondary: '#B3B8C2',
  textOnPrimary: BRAND.deepAubergine,
  textOnAccent: BRAND.deepAubergine,
  border: 'rgba(221, 227, 232, 0.12)',
  borderStrong: 'rgba(221, 227, 232, 0.24)',
  divider: 'rgba(221, 227, 232, 0.12)',
  error: '#F28B82',
  errorSoft: 'rgba(242, 139, 130, 0.16)',
  success: '#7AD0A8',
  successSoft: 'rgba(122, 208, 168, 0.16)',
  shadow: '#000000',
  tabBarBg: '#260922',
  statusBarStyle: 'light',
};

export function getTheme(mode) {
  return mode === 'dark' ? DARK_THEME : LIGHT_THEME;
}

export default BRAND;
