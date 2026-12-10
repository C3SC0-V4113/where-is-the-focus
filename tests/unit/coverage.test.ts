import { describe, expect, it } from 'vitest';

import { getCoverage } from '@/lib/focus/coverage';

describe('Lab 3 focus coverage', () => {
  it('marks at least 99% visibility as complete', () => {
    expect(
      getCoverage({ targetTop: 0, targetBottom: 100, headerBottom: 0, bannerTop: 99 })
    ).toEqual({ visibleRatio: 0.99, status: 'complete' });
  });

  it('marks full visibility as complete', () => {
    expect(
      getCoverage({ targetTop: 0, targetBottom: 100, headerBottom: 0, bannerTop: 100 })
    ).toEqual({ visibleRatio: 1, status: 'complete' });
  });

  it('marks positive visibility below 99% as partial', () => {
    expect(
      getCoverage({ targetTop: 100, targetBottom: 200, headerBottom: 150, bannerTop: 180 })
    ).toEqual({ visibleRatio: 0.3, status: 'partial' });
  });

  it('marks a fully obscured target as covered', () => {
    expect(
      getCoverage({ targetTop: 100, targetBottom: 200, headerBottom: 150, bannerTop: 150 })
    ).toEqual({ visibleRatio: 0, status: 'covered' });
  });

  it('marks disjoint target and safe-area rectangles as covered', () => {
    expect(
      getCoverage({ targetTop: 200, targetBottom: 300, headerBottom: 0, bannerTop: 100 })
    ).toEqual({ visibleRatio: 0, status: 'covered' });
  });

  it('treats a zero-height target as covered without dividing by zero', () => {
    expect(
      getCoverage({ targetTop: 100, targetBottom: 100, headerBottom: 0, bannerTop: 200 })
    ).toEqual({ visibleRatio: 0, status: 'covered' });
  });

  it('treats a negative-height target as covered', () => {
    expect(
      getCoverage({ targetTop: 200, targetBottom: 100, headerBottom: 0, bannerTop: 300 })
    ).toEqual({ visibleRatio: 0, status: 'covered' });
  });

  it('treats non-finite coordinates as covered', () => {
    expect(
      getCoverage({ targetTop: Number.NaN, targetBottom: 100, headerBottom: 0, bannerTop: 200 })
    ).toEqual({ visibleRatio: 0, status: 'covered' });
  });
});
