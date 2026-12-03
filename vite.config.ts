import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';

/**
 * Generates dist/offline-assets.json listing build assets (excluding /engine/* WASM)
 * so the PWA can cache learning routes on demand without forcing a 1.87 MB Stockfish download.
 */
function offlineAssetsManifestPlugin(): Plugin {
  return {
    name: 'chess-atlas-offline-manifest',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const assetsDir = path.join(distDir, 'assets');
      if (!fs.existsSync(distDir)) return;

      const urls = ['/', '/index.html', '/manifest.webmanifest', '/atlas-icon.svg'];
      if (fs.existsSync(assetsDir)) {
        for (const file of fs.readdirSync(assetsDir)) {
          if (file.endsWith('.js') || file.endsWith('.css')) {
            urls.push(`/assets/${file}`);
          }
        }
      }
      fs.writeFileSync(
        path.join(distDir, 'offline-assets.json'),
        JSON.stringify({ generatedAt: new Date().toISOString(), assets: urls }, null, 2)
      );
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), offlineAssetsManifestPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    open: false,
  },
});
