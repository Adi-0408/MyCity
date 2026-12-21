import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          motion: ['gsap', 'lenis', 'framer-motion'],
          'firebase-core': ['firebase/app', 'firebase/auth', 'firebase/analytics'],
          'firebase-firestore': ['firebase/firestore'],
        },
      },
    },
  },
});
