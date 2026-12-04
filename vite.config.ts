import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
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

/**
 * Ships axe-core's own minified build, unmodified and with its MPL-2.0 header, as
 * `vendor/axe.min.js`. The service worker injects it only when a scan is requested, so it is
 * never loaded into pages that aren't being scanned.
 */
function vendorAxe(): CrxPlugin {
  const source = () => readFileSync(alias('./node_modules/axe-core/axe.min.js'), 'utf8');
  const fileName = 'vendor/axe.min.js';
  return {
    name: 'a11y-lens:vendor-axe',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName, source: source() });
    },
    configureServer(server) {
      // Development builds are written by CRXJS; add the vendor file alongside them.
      server.httpServer?.once('listening', () => {
        const out = resolve(server.config.root, server.config.build.outDir, fileName);
        mkdirSync(dirname(out), { recursive: true });
        writeFileSync(out, source());
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), crx({ manifest }), stripWebAccessibleResources(), vendorAxe()],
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
