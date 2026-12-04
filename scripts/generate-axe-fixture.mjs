// Regenerates tests/fixtures/axe/known-issues.json by running the bundled axe-core version in
// Chrome against tests/fixtures/pages/known-issues.html, with the same tags A11Y Lens uses.
//
//   node scripts/generate-axe-fixture.mjs [path-to-chrome]
//
// The fixture is real axe output, so findings-model tests exercise real data.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const root = resolve(import.meta.dirname, '..');
const page = resolve(root, 'tests/fixtures/pages/known-issues.html');
const axeSource = readFileSync(resolve(root, 'node_modules/axe-core/axe.min.js'), 'utf8');
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

const browser = await chromium.launch(process.argv[2] ? { executablePath: process.argv[2] } : {});
const tab = await browser.newPage();
await tab.goto(pathToFileURL(page).href);
await tab.addScriptTag({ content: axeSource });
const results = await tab.evaluate(
  (runTags) => window.axe.run(document, { runOnly: { type: 'tag', values: runTags } }),
  tags,
);
await browser.close();

// Keep the fixture small and stable: drop node details for passes/inapplicable, plus
// environment fields that change on every run.
for (const key of ['passes', 'inapplicable']) {
  results[key] = results[key].map(({ id, impact, tags: t, help, description, helpUrl }) => ({
    id,
    impact,
    tags: t,
    help,
    description,
    helpUrl,
    nodes: [],
  }));
}
results.timestamp = '2026-12-04T12:00:00.000Z';
results.url = 'https://northwind-coffee.test/menu';
results.testEnvironment = { userAgent: 'fixture', windowWidth: 1280, windowHeight: 800 };

const out = resolve(root, 'tests/fixtures/axe/known-issues.json');
writeFileSync(out, `${JSON.stringify(results, null, 2)}\n`);
console.warn(
  `Wrote ${out}: ${results.violations.length} violations, ${results.incomplete.length} needs review`,
);
