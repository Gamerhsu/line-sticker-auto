
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // Change absolute path to relative path for easier static deployment
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
