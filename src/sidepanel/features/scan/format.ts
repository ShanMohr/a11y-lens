import type { Finding } from '@core/findings/model';

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "1.4.3 AA" for each criterion, or "Best practice". */
export function criteriaLabels(finding: Finding): string[] {
  if (finding.criteria.length === 0) return ['Best practice'];
  return finding.criteria.map((c) => `${c.id} ${c.level}`);
}

/**
 * axe failure summaries look like:
 *   "Fix any of the following:\n  Element does not have an alt attribute\n  …"
 * This turns them into groups the UI can render as lists.
 */
export function parseFixSummary(summary: string): { heading: string; items: string[] }[] {
  const groups: { heading: string; items: string[] }[] = [];
  for (const raw of summary.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (/^Fix (any|all) of the following:?$/i.test(line)) {
      groups.push({ heading: line.replace(/:?$/, ':'), items: [] });
    } else if (groups.length) {
      groups[groups.length - 1]?.items.push(line);
    } else {
      groups.push({ heading: '', items: [line] });
    }
  }
  return groups;
}

export function formatDuration(ms: number) {
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
}

export function formatTime(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}
