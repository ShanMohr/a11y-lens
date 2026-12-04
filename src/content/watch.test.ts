import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stopWatching, watchForChanges } from './watch';

beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = '<main></main>';
});
afterEach(() => {
  stopWatching();
  vi.useRealTimers();
});

const flush = async () => {
  await Promise.resolve(); // let MutationObserver callbacks run
  vi.advanceTimersByTime(1000);
};

describe('watchForChanges', () => {
  it('reports once after several changes and a quiet period', async () => {
    const onChange = vi.fn();
    watchForChanges(onChange);
    const main = document.querySelector('main');
    for (let i = 0; i < 5; i++) main?.append(document.createElement('p'));
    await flush();
    expect(onChange).toHaveBeenCalledTimes(1);
    main?.append(document.createElement('p'));
    await flush();
    expect(onChange).toHaveBeenCalledTimes(1); // stops after reporting
  });

  it('ignores tiny changes', async () => {
    const onChange = vi.fn();
    watchForChanges(onChange);
    document.querySelector('main')?.append(document.createElement('p'));
    await flush();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('ignores the A11Y Lens overlay itself', async () => {
    const onChange = vi.fn();
    watchForChanges(onChange);
    for (let i = 0; i < 5; i++) document.body.append(document.createElement('a11y-lens-overlay'));
    await flush();
    expect(onChange).not.toHaveBeenCalled();
  });
});
