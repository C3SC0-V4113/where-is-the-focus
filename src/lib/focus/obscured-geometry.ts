import { getCoverage, type CoverageResult } from './coverage';
export interface VerticalRect {
  top: number;
  bottom: number;
}
export function getObscuredCoverage(
  target: VerticalRect,
  header: VerticalRect,
  banner: VerticalRect
): CoverageResult & { insideSafeArea: boolean } {
  return {
    ...getCoverage({
      targetTop: target.top,
      targetBottom: target.bottom,
      headerBottom: header.bottom,
      bannerTop: banner.top,
    }),
    insideSafeArea: target.top >= header.bottom && target.bottom <= banner.top,
  };
}
interface ScrollportGeometry {
  top: number;
  clientTop: number;
  clientHeight: number;
  scrollHeight: number;
  scrollTop: number;
  paddingTop: number;
  paddingBottom: number;
}
export function getSafeScrollTop(shop: ScrollportGeometry, target: VerticalRect): number | null {
  if (!Number.isFinite(shop.paddingTop) || !Number.isFinite(shop.paddingBottom)) return null;
  const scrollportTop = shop.top + shop.clientTop;
  const safeTop = scrollportTop + shop.paddingTop;
  const safeBottom = scrollportTop + shop.clientHeight - shop.paddingBottom;
  const delta =
    target.top < safeTop
      ? target.top - safeTop
      : target.bottom > safeBottom
        ? target.bottom - safeBottom
        : 0;
  const maxScroll = shop.scrollHeight - shop.clientHeight;
  const nextScrollTop = Math.max(0, Math.min(maxScroll, shop.scrollTop + delta));
  return nextScrollTop === shop.scrollTop ? null : nextScrollTop;
}
