// Prints the CHANGELOG.md section for a version, used as GitHub Release notes.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const version = process.argv[2];
if (!version) {
  console.error('Usage: node scripts/changelog-section.mjs <version>');
  process.exit(1);
}

const changelog = readFileSync(resolve(import.meta.dirname, '../CHANGELOG.md'), 'utf8');
const escaped = version.replace(/\./g, '\\.');
const match = new RegExp(
  `^## \\[${escaped}\\][^\\n]*\\n([\\s\\S]*?)(?=^## \\[|^\\[[^\\]]+\\]:|(?![\\s\\S]))`,
  'm',
).exec(changelog);

if (!match?.[1]?.trim()) {
  console.error(`No CHANGELOG.md section found for ${version}`);
  process.exit(1);
}
process.stdout.write(`${match[1].trim()}\n`);
