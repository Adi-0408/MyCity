/**
 * Design tokens for apnocity landing page & admin UI.
 * Palette: Deep Indigo (#1E1B4B), Saffron Orange (#F59E0B),
 * Warm Off-White (#FFFBF5), Mint (#10B981).
 */
export const TOKENS = {
  colors: {
    indigoDeep: '#1E1B4B',
    indigoMid: '#312E81',
    indigoSoft: '#EEF2FF',
    saffron: '#F59E0B',
    saffronDark: '#D97706',
    saffronLight: '#FEF3C7',
    cream: '#FFFBF5',
    creamAlt: '#FFF6E8',
    mint: '#10B981',
    mintDark: '#059669',
    mintLight: '#D1FAE5',
    slateText: '#475569',
    borderWarm: '#E7DFD3',
    adminBackground: '#0B1020',
    adminSurface: '#141C32',
    adminSurfaceRaised: '#1B2540',
    adminBorder: 'rgba(189, 202, 231, 0.16)',
    adminText: '#F7F8FC',
    adminMuted: '#B4C1DA',
  },
  radii: {
    card: '20px',
    pill: '9999px',
    phone: '38px',
  },
  shadows: {
    soft: '0 10px 30px -10px rgba(30, 27, 75, 0.10), 0 4px 12px -4px rgba(30, 27, 75, 0.06)',
    card: '0 20px 50px -15px rgba(30, 27, 75, 0.14), 0 8px 20px -8px rgba(30, 27, 75, 0.08)',
  },
  spacing: {
    sectionPadY: 'clamp(4rem, 7vw, 6.5rem)',
  },
  motion: {
    quick: 0.16,
    standard: 0.24,
    reveal: 0.6,
    ease: [0.22, 1, 0.36, 1],
  },
};
