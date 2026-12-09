export type CoverageStatus = 'complete' | 'partial' | 'covered';

export interface CoverageGeometry {
  targetTop: number;
  targetBottom: number;
  headerBottom: number;
  bannerTop: number;
}

export interface CoverageResult {
  visibleRatio: number;
  status: CoverageStatus;
}

export function getCoverage({
  targetTop,
  targetBottom,
  headerBottom,
  bannerTop,
}: CoverageGeometry): CoverageResult {
  const values = [targetTop, targetBottom, headerBottom, bannerTop];
  const targetHeight = targetBottom - targetTop;

  if (values.some((value) => !Number.isFinite(value)) || targetHeight <= 0) {
    return { visibleRatio: 0, status: 'covered' };
  }

  const visibleTop = Math.max(targetTop, headerBottom);
  const visibleBottom = Math.min(targetBottom, bannerTop);
  const visibleRatio = Math.max(0, visibleBottom - visibleTop) / targetHeight;
  const status = visibleRatio >= 0.99 ? 'complete' : visibleRatio > 0 ? 'partial' : 'covered';

  return { visibleRatio, status };
}
