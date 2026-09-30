import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // The login-page shield is bundled into the JS as a data URI so it paints
    // with the rest of the page instead of arriving after it. Everything else
    // keeps Vite's default 4 KB rule.
    assetsInlineLimit: (filePath) => (filePath.replace(/\\/g, '/').includes('/src/assets/logo-') ? true : undefined),
    rollupOptions: {
      output: {
        entryFileNames: `assets/[name]-[hash]-v3.js`,
        chunkFileNames: `assets/[name]-[hash]-v3.js`,
        assetFileNames: `assets/[name]-[hash]-v3.[ext]`,
      },
    },
  },
  server: {
    port: 5173,
    host: '0.0.0.0',
    strictPort: false,
    allowedHosts: true,
  },
});
