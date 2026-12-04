// Zips the production build into release/a11y-lens-<version>.zip after checking that the
// package and manifest versions agree. Uses the system `zip` (present on macOS and CI).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const { version } = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const manifestPath = resolve(root, 'dist/manifest.json');

if (!existsSync(manifestPath)) {
  console.error('dist/manifest.json not found. Run `npm run build` first.');
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
if (manifest.version !== version) {
  console.error(`Version mismatch: package.json ${version}, manifest ${manifest.version}`);
  process.exit(1);
}
if (manifest.web_accessible_resources) {
  console.error('Build exposes web_accessible_resources; refusing to package.');
  process.exit(1);
}

const outDir = resolve(root, 'release');
const zipPath = resolve(outDir, `a11y-lens-${version}.zip`);
mkdirSync(outDir, { recursive: true });
rmSync(zipPath, { force: true });
execFileSync('zip', ['-r', '-X', '-q', zipPath, '.'], {
  cwd: resolve(root, 'dist'),
  stdio: 'inherit',
});
console.warn(`Packaged ${zipPath}`);
