import { describe, expect, it } from 'vitest';

import { RING_DEFAULTS, RING_RANGES, ringLabReducer } from '@/lib/focus/ring-lab-state';

describe('Lab 2 reducer', () => {
  it('starts from the artifact defaults and slider ranges', () => {
    expect(RING_DEFAULTS).toEqual({
      style: 'solid',
      color: 'blue',
      background: 'light',
      width: 3,
      offset: 3,
    });
    expect(RING_RANGES).toEqual({
      width: { min: 1, max: 6, step: 1 },
      offset: { min: 0, max: 8, step: 1 },
    });
  });

  it.each([
    [{ type: 'style', value: 'double' }, { style: 'double' }],
    [{ type: 'color', value: 'pastel' }, { color: 'pastel' }],
    [{ type: 'background', value: 'photo' }, { background: 'photo' }],
    [{ type: 'width', value: 6 }, { width: 6 }],
    [{ type: 'offset', value: 8 }, { offset: 8 }],
  ] as const)('applies the %s action without changing other fields', (action, change) => {
    const state = { ...RING_DEFAULTS };

    expect(ringLabReducer(state, action)).toEqual({ ...RING_DEFAULTS, ...change });
    expect(state).toEqual(RING_DEFAULTS);
  });
});
