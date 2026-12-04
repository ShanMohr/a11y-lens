import type { AxeResults, RunOptions } from 'axe-core';
import { normalizeAxe } from '@core/findings/axe';
import { RESULT_TYPES, SCAN_TAGS } from '@core/findings/scan-config';
import type { ScanResult } from '@core/messaging/protocol';
import { headingOutline } from './checks/headings';

/** axe-core is injected separately (vendor/axe.min.js) only when a scan is requested. */
interface AxeApi {
  run: (context: Document, options: RunOptions) => Promise<AxeResults>;
  version: string;
}

declare global {
  interface Window {
    axe?: AxeApi;
  }
}

export class ScanError extends Error {}

let running: Promise<ScanResult> | null = null;

/**
 * Runs axe-core and the heading outline on the current document. Concurrent requests share
 * the scan already in progress rather than starting another.
 */
export function runScan(): Promise<ScanResult> {
  running ??= scan().finally(() => {
    running = null;
  });
  return running;
}

async function scan(): Promise<ScanResult> {
  const axe = window.axe;
  if (!axe) throw new ScanError('The accessibility engine is not loaded on this page.');

  const started = performance.now();
  const options: RunOptions = {
    runOnly: { type: 'tag', values: [...SCAN_TAGS] },
    resultTypes: [...RESULT_TYPES],
    // Cross-origin iframes would need axe injected into every frame; v0.2 scans the top
    // document (including open shadow DOM) and says so in the UI.
    iframes: false,
    elementRef: false,
  };

  let results: AxeResults;
  try {
    results = await axe.run(document, options);
  } catch (error) {
    throw new ScanError(
      `The scan could not finish: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  const outline = headingOutline(document);
  const report = normalizeAxe(results, {
    title: document.title,
    durationMs: Math.round(performance.now() - started),
  });
  return { report, outline };
}
