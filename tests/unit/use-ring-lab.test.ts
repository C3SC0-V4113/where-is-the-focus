import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { useRingLab } from '@/components/focus/use-ring-lab';

const unmounts: (() => void)[] = [];

afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount());
});

describe('useRingLab', () => {
  it('exposes the defaults and derives whether colors are disabled', () => {
    const view = renderHook(() => useRingLab());
    unmounts.push(view.unmount);

    expect(view.result.current.state).toEqual({
      style: 'solid',
      color: 'blue',
      background: 'light',
      width: 3,
      offset: 3,
    });
    expect(view.result.current.colorsDisabled).toBe(false);

    act(() => view.result.current.setStyle('double'));
    expect(view.result.current.colorsDisabled).toBe(true);
    act(() => view.result.current.setStyle('dotted'));
    expect(view.result.current.colorsDisabled).toBe(false);
  });

  it('updates each state field through its typed action', () => {
    const view = renderHook(() => useRingLab());
    unmounts.push(view.unmount);

    act(() => {
      view.result.current.setStyle('dashed');
      view.result.current.setColor('pastel');
      view.result.current.setBackground('photo');
      view.result.current.setWidth(6);
      view.result.current.setOffset(8);
    });

    expect(view.result.current.state).toEqual({
      style: 'dashed',
      color: 'pastel',
      background: 'photo',
      width: 6,
      offset: 8,
    });
  });
});
