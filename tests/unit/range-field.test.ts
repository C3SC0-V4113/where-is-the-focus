import { describe, expect, it } from 'vitest';

import { normalizeRangeValue } from '@/components/focus/range-field';

describe('normalizeRangeValue', () => {
  it('returns the scalar value or first thumb value', () => {
    expect(normalizeRangeValue(4, 3)).toBe(4);
    expect(normalizeRangeValue([5, 8], 3)).toBe(5);
  });

  it('uses the fallback when the slider has no thumb value', () => {
    expect(normalizeRangeValue([], 3)).toBe(3);
  });
});
