/**
 * Design tokens for apnocity landing page & admin UI.
 * Palette derived from the apnocity logo: Deep Royal Purple (#1B0642),
 * Electric Violet (#7C3AED), Hot Magenta (#E11D84), Amber Gold (#FFB800),
 * Crisp Lavender-White (#FAF7FF), and Mint (#10B981).
 */
export const TOKENS = {
  colors: {
    indigoDeep: '#1B0642',
    indigoMid: '#4C1D95',
    indigoSoft: '#F3ECFF',
    saffron: '#E11D84',
    saffronDark: '#BE185D',
    saffronLight: '#FAE8FF',
    cream: '#FAF7FF',
    creamAlt: '#F3ECFF',
    mint: '#10B981',
    mintDark: '#059669',
    mintLight: '#D1FAE5',
    brandViolet: '#7C3AED',
    brandMagenta: '#D946EF',
    brandPink: '#FF2E93',
    brandGold: '#FFB800',
    slateText: '#475569',
    borderWarm: '#E6DCF5',
    adminBackground: '#0F0724',
    adminSurface: '#190C38',
    adminSurfaceRaised: '#24124D',
    adminBorder: 'rgba(196, 181, 253, 0.18)',
    adminText: '#F8F5FF',
    adminMuted: '#C4B5FD',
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
