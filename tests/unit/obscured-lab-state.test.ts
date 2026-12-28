import { describe, expect, it } from 'vitest';

import { initialObscuredLabState, obscuredLabReducer } from '@/lib/focus/obscured-lab-state';
describe('Lab 3 state', () => {
  it('announces coverage and records then resets the fallback', () => {
    const announced = obscuredLabReducer(initialObscuredLabState, {
      type: 'announce',
      announcement: { name: 'Trail shoes', status: 'partial' },
    });
    expect(announced).toEqual({
      announcement: { name: 'Trail shoes', status: 'partial' },
      fallbackUsed: false,
    });
    const fallback = obscuredLabReducer(announced, { type: 'fallback-used' });
    expect(fallback.fallbackUsed).toBe(true);
    expect(obscuredLabReducer(fallback, { type: 'focus' })).toEqual({
      ...announced,
      fallbackUsed: false,
    });
  });

  it('keeps the same state when the message does not change', () => {
    const announce = (status: 'partial' | 'covered') =>
      ({ type: 'announce', announcement: { name: 'Trail shoes', status } }) as const;
    const announced = obscuredLabReducer(initialObscuredLabState, announce('partial'));

    expect(obscuredLabReducer(announced, announce('partial'))).toBe(announced);
    expect(obscuredLabReducer(announced, announce('covered')).announcement?.status).toBe('covered');
  });
});
