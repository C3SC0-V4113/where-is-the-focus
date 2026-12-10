import { afterEach, describe, expect, it, vi } from 'vitest';

import { nextFrame } from '@/lib/focus/next-frame';

afterEach(() => vi.unstubAllGlobals());
describe('nextFrame', () => {
  it('resolves after one animation frame', async () => {
    let callback = () => {};
    vi.stubGlobal('requestAnimationFrame', (next: () => void) => {
      callback = next;
      return 1;
    });
    const done = vi.fn();
    const frame = nextFrame().then(done);
    expect(done).not.toHaveBeenCalled();
    callback();
    await frame;
    expect(done).toHaveBeenCalledOnce();
  });
  it('cancels and resolves a pending frame when aborted', async () => {
    vi.stubGlobal('requestAnimationFrame', () => 7);
    const cancel = vi.fn();
    vi.stubGlobal('cancelAnimationFrame', cancel);
    const controller = new AbortController();
    const frame = nextFrame(controller.signal);
    controller.abort();
    await expect(frame).resolves.toBeUndefined();
    expect(cancel).toHaveBeenCalledWith(7);
  });
});
