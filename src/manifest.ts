import { defineManifest } from '@crxjs/vite-plugin';
import pkg from '../package.json' with { type: 'json' };

/**
 * Permissions are deliberately minimal:
 * - `activeTab` + `scripting`: inspect the current tab after the user clicks the toolbar icon.
 * - `sidePanel`: the interface lives in Chrome's side panel.
 * - `storage`: theme preference and per-tab session state, stored locally.
 * Host access is optional and requested per site at runtime (see docs/permissions.md).
 */
export default defineManifest({
  manifest_version: 3,
  name: 'A11Y Lens — Accessibility Developer Toolkit',
  short_name: 'A11Y Lens',
  description:
    'Inspect any page for accessibility issues, check colour contrast and simulate colour vision deficiencies. Runs entirely in your browser.',
  version: pkg.version,
  minimum_chrome_version: '120',
  icons: {
    16: 'public/icons/icon-16.png',
    32: 'public/icons/icon-32.png',
    48: 'public/icons/icon-48.png',
    128: 'public/icons/icon-128.png',
  },
  action: {
    default_title: 'Inspect this page with A11Y Lens',
    default_icon: {
      16: 'public/icons/icon-16.png',
      32: 'public/icons/icon-32.png',
    },
  },
  side_panel: { default_path: 'src/sidepanel/index.html' },
  background: { service_worker: 'src/background/service-worker.ts', type: 'module' },
  permissions: ['activeTab', 'scripting', 'sidePanel', 'storage'],
  optional_host_permissions: ['<all_urls>'],
  commands: {
    _execute_action: {
      suggested_key: { default: 'Alt+Shift+A' },
      description: 'Inspect this page with A11Y Lens',
    },
  },
  content_security_policy: {
    extension_pages: "script-src 'self'; object-src 'self'",
  },
});
