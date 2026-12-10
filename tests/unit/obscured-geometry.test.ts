import { describe, expect, it } from 'vitest';

import { getObscuredCoverage, getSafeScrollTop } from '@/lib/focus/obscured-geometry';
describe('Lab 3 geometry', () => {
  it('derives coverage and safe-area inclusion from rectangles', () => {
    expect(
      getObscuredCoverage({ top: 5, bottom: 105 }, { top: 0, bottom: 20 }, { top: 80, bottom: 100 })
    ).toEqual({ visibleRatio: 0.6, status: 'partial', insideSafeArea: false });
  });
  it('calculates the smallest scroll that places a target inside safe padding', () => {
    expect(
      getSafeScrollTop(
        {
          top: 0,
          clientTop: 1,
          clientHeight: 200,
          scrollHeight: 500,
          scrollTop: 100,
          paddingTop: 20,
          paddingBottom: 30,
        },
        { top: 150, bottom: 190 }
      )
    ).toBe(119);
  });
  it('returns null when the target is safe or padding is not measurable', () => {
    const shop = {
      top: 0,
      clientTop: 1,
      clientHeight: 200,
      scrollHeight: 500,
      scrollTop: 100,
      paddingTop: 20,
      paddingBottom: 30,
    };
    expect(getSafeScrollTop(shop, { top: 50, bottom: 80 })).toBeNull();
    expect(
      getSafeScrollTop({ ...shop, paddingTop: Number.NaN }, { top: 0, bottom: 40 })
    ).toBeNull();
  });
});
