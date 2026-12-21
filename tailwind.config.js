/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        indigoDeep: '#1E1B4B',
        indigoMid: '#312E81',
        saffron: '#F59E0B',
        saffronDark: '#D97706',
        cream: '#FFFBF5',
        mint: '#10B981',
        mintDark: '#059669',
      },
      fontFamily: {
        heading: ['Poppins', 'Noto Sans Devanagari', 'sans-serif'],
        sans: ['Inter', 'Noto Sans Devanagari', 'sans-serif'],
        marathi: ['Noto Sans Devanagari', 'Inter', 'sans-serif'],
      },
      borderRadius: {
        card: '20px',
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(30, 27, 75, 0.10), 0 4px 12px -4px rgba(30, 27, 75, 0.06)',
        card: '0 20px 50px -15px rgba(30, 27, 75, 0.14), 0 8px 20px -8px rgba(30, 27, 75, 0.08)',
        glow: '0 0 40px -10px rgba(245, 158, 11, 0.35)',
      },
    },
  },
  plugins: [],
};
