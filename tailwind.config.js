/** @type {import('tailwindcss').Config} */
export default {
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
      },
      fontFamily: {
        heading: ['Poppins', 'Noto Sans Devanagari', 'sans-serif'],
        sans: ['Inter', 'Noto Sans Devanagari', 'sans-serif'],
        marathi: ['Noto Sans Devanagari', 'Inter', 'sans-serif'],
        editorial: ['"Playfair Display"', '"DM Serif Display"', 'Georgia', 'serif'],
        ui: ['"Plus Jakarta Sans"', 'Inter', '"Noto Sans Devanagari"', 'sans-serif'],
      },
      borderRadius: {
        card: '20px',
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(27, 6, 66, 0.12), 0 4px 12px -4px rgba(124, 58, 237, 0.08)',
        card: '0 20px 50px -15px rgba(27, 6, 66, 0.18), 0 8px 20px -8px rgba(124, 58, 237, 0.12)',
        glow: '0 0 40px -10px rgba(217, 70, 239, 0.42)',
      },
    },
  },
  plugins: [],
};
