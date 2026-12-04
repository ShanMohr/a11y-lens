import { fileURLToPath, URL } from 'node:url';
import { crx, type CrxPlugin } from '@crxjs/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import manifest from './src/manifest.ts';

const alias = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/**
 * The content script is injected with `chrome.scripting.executeScript({ files })`, which does
 * not need `web_accessible_resources`. CRXJS adds an entry anyway; exposing it would let any
 * website detect that A11Y Lens is installed, so production builds remove it.
 */
function stripWebAccessibleResources(): CrxPlugin {
  return {
    name: 'a11y-lens:strip-web-accessible-resources',
    apply: 'build',
    enforce: 'post',
    renderCrxManifest(manifest) {
      delete manifest.web_accessible_resources;
      return manifest;
    },
  };
}

export default defineConfig({
  plugins: [react(), crx({ manifest }), stripWebAccessibleResources()],
  resolve: {
    alias: {
      '@core': alias('./src/core'),
      '@sidepanel': alias('./src/sidepanel'),
      '@content': alias('./src/content'),
      '@background': alias('./src/background'),
    },
  },
  publicDir: false,
  build: {
    target: 'chrome120',
    sourcemap: false,
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    strictPort: true,
    cors: { origin: [/chrome-extension:\/\//] },
  },
});
