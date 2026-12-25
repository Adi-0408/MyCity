/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        indigoDeep: '#1B0642',
        indigoMid: '#4C1D95',
        saffron: '#E11D84',
        saffronDark: '#BE185D',
        cream: '#FAF7FF',
        mint: '#10B981',
        mintDark: '#059669',
        brandViolet: '#7C3AED',
        brandMagenta: '#D946EF',
        brandPink: '#FF2E93',
        brandGold: '#FFB800',
        // Admin Editorial Plum & Coral palette (shared across App + Admin)
        plum: {
          950: '#130916',
          900: '#201026',
          850: '#2e0a24',
          800: '#3d0e31',
          700: '#5d1d4a',
          600: '#7a2b61',
          200: '#dfd6e1',
          100: '#efeaf0',
          50: '#f8f4f9',
        },
        coral: {
          DEFAULT: '#ee6244',
          bright: '#f06343',
          dark: '#da5235',
          soft: '#fbeee6',
        },
        sage: {
          DEFAULT: '#266b28',
          deep: '#255320',
          tint: '#e3efe0',
          border: '#c5dfc0',
        },
      },
      fontFamily: {
        heading: ['Poppins', 'Noto Sans Devanagari', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'Noto Sans Devanagari', 'sans-serif'],
        marathi: ['Noto Sans Devanagari', 'Inter', 'sans-serif'],
        editorial: ['"Playfair Display"', '"DM Serif Display"', 'Georgia', 'serif'],
        ui: ['"Plus Jakarta Sans"', 'Inter', '"Noto Sans Devanagari"', 'sans-serif'],
      },
      borderRadius: {
        card: '18px',
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(46, 10, 36, 0.12), 0 4px 12px -4px rgba(93, 29, 74, 0.08)',
        card: '0 20px 50px -15px rgba(46, 10, 36, 0.18), 0 8px 20px -8px rgba(93, 29, 74, 0.10)',
        plum: '0 14px 32px -12px rgba(46, 10, 36, 0.42)',
        coral: '0 6px 16px -4px rgba(240, 99, 67, 0.42)',
        glow: '0 0 40px -10px rgba(217, 70, 239, 0.42)',
      },
    },
  },
  plugins: [],
};
