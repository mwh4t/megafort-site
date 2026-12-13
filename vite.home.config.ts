import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  base: '/home/',
  publicDir: false,
  build: {
    outDir: 'dist-home',
    rolldownOptions: { input: 'home.html' },
  },
});
