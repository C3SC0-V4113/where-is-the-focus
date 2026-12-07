import { describe, expect, it } from 'vitest';

import { oklchToSrgbHex } from '@/lib/focus/contrast';

describe('OKLCH color conversion', () => {
  it('converts the Lab 2 blue palette entry back to its 8-bit sRGB hex', () => {
    expect(oklchToSrgbHex([0.44025, 0.24824, 267.0936])).toBe('#1d2fd8');
  });

  it('preserves the artifact shorthand for white and the full ink hex', () => {
    expect(oklchToSrgbHex([1, 0, 0], true)).toBe('#fff');
    expect(oklchToSrgbHex([0.191251, 0, 0])).toBe('#141414');
  });
});
