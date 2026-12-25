import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useCopyFeedback } from '@/hooks/use-copy-feedback';

const labels = { copied: 'Copiado', selectAndCopy: 'Selecciona y copia' };

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function setClipboard(writeText: ReturnType<typeof vi.fn>) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useCopyFeedback', () => {
  it('reports success and the select-and-copy fallback', async () => {
    setClipboard(vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('no')));
    const view = renderHook(() => useCopyFeedback(labels));

    await act(() => view.result.current.copy('a', null));
    expect(view.result.current.feedback).toBe('Copiado');
    await act(() => view.result.current.copy('b', null));
    expect(view.result.current.feedback).toBe('Selecciona y copia');
  });

  it('empties the feedback while a new copy is pending', async () => {
    const first = deferred();
    const second = deferred();
    setClipboard(vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise));
    const view = renderHook(() => useCopyFeedback(labels));

    let firstCall!: Promise<void>;
    act(() => {
      firstCall = view.result.current.copy('a', null);
    });
    await act(async () => {
      first.resolve();
      await firstCall;
    });
    expect(view.result.current.feedback).toBe('Copiado');

    act(() => {
      void view.result.current.copy('b', null);
    });
    expect(view.result.current.feedback).toBe('');
    await act(async () => {
      second.resolve();
      await second.promise;
    });
    expect(view.result.current.feedback).toBe('Copiado');
  });

  it('ignores a result that settles after clear()', async () => {
    const pending = deferred();
    setClipboard(vi.fn().mockReturnValue(pending.promise));
    const view = renderHook(() => useCopyFeedback(labels));

    let call!: Promise<void>;
    act(() => {
      call = view.result.current.copy('a', null);
    });
    act(() => view.result.current.clear());
    await act(async () => {
      pending.resolve();
      await call;
    });
    expect(view.result.current.feedback).toBe('');
  });

  it('ignores an older result, success or failure, after a newer copy', async () => {
    for (const outcome of ['resolve', 'reject'] as const) {
      const older = deferred();
      const newer = deferred();
      setClipboard(vi.fn().mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise));
      const view = renderHook(() => useCopyFeedback(labels));

      let olderCall!: Promise<void>;
      let newerCall!: Promise<void>;
      act(() => {
        olderCall = view.result.current.copy('a', null);
        newerCall = view.result.current.copy('b', null);
      });
      await act(async () => {
        if (outcome === 'resolve') older.resolve();
        else older.reject(new Error('denied'));
        await olderCall;
      });
      expect(view.result.current.feedback).toBe('');
      await act(async () => {
        newer.resolve();
        await newerCall;
      });
      expect(view.result.current.feedback).toBe('Copiado');
      view.unmount();
    }
  });
});
