import { useCallback, useRef, useState, type FocusEventHandler } from 'react';

import { getCoverage, type CoverageStatus } from '@/lib/focus/coverage';

interface Announcement {
  name: string;
  status: CoverageStatus;
}

interface Options {
  scrollPadding: boolean;
}

function readCoverage(target: HTMLAnchorElement, header: HTMLElement, banner: HTMLDivElement) {
  const targetRect = target.getBoundingClientRect();
  return getCoverage({
    targetTop: targetRect.top,
    targetBottom: targetRect.bottom,
    headerBottom: header.getBoundingClientRect().bottom,
    bannerTop: banner.getBoundingClientRect().top,
  });
}

function scrollShopToRespectPadding(shop: HTMLDivElement, target: HTMLAnchorElement) {
  const style = getComputedStyle(shop);
  const paddingTop = Number.parseFloat(style.scrollPaddingTop);
  const paddingBottom = Number.parseFloat(style.scrollPaddingBottom);
  if (!Number.isFinite(paddingTop) || !Number.isFinite(paddingBottom)) return false;

  const shopRect = shop.getBoundingClientRect();
  const scrollportTop = shopRect.top + shop.clientTop;
  const safeTop = scrollportTop + paddingTop;
  const safeBottom = scrollportTop + shop.clientHeight - paddingBottom;
  const targetRect = target.getBoundingClientRect();
  const delta =
    targetRect.top < safeTop
      ? targetRect.top - safeTop
      : targetRect.bottom > safeBottom
        ? targetRect.bottom - safeBottom
        : 0;
  const maxScroll = shop.scrollHeight - shop.clientHeight;
  const nextScrollTop = Math.max(0, Math.min(maxScroll, shop.scrollTop + delta));
  if (nextScrollTop === shop.scrollTop) return false;

  shop.scrollTop = nextScrollTop;
  return true;
}

export function useObscuredCoverage({ scrollPadding }: Options) {
  const headerRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const shopRef = useRef<HTMLDivElement>(null);
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [fallbackUsed, setFallbackUsed] = useState(false);

  const handleFocus = useCallback<FocusEventHandler<HTMLUListElement>>(
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLAnchorElement)) return;
      setFallbackUsed(false);

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          const header = headerRef.current;
          const banner = bannerRef.current;
          const shop = shopRef.current;
          if (document.activeElement !== target || !header || !banner || !shop) return;

          const initialCoverage = readCoverage(target, header, banner);
          // Firefox bug 2097414: sequential focus can leave sticky content covering a target.
          // https://bugzilla.mozilla.org/show_bug.cgi?id=2097414
          const moved =
            scrollPadding &&
            initialCoverage.status !== 'complete' &&
            scrollShopToRespectPadding(shop, target);
          if (moved) setFallbackUsed(true);

          const announce = () => {
            if (document.activeElement !== target) return;
            const result = readCoverage(target, header, banner);
            const name =
              target.querySelector('[data-product-name]')?.textContent ?? target.textContent;
            if (name) setAnnouncement({ name, status: result.status });
          };

          if (moved) window.requestAnimationFrame(announce);
          else announce();
        });
      });
    },
    [scrollPadding]
  );

  return { announcement, bannerRef, fallbackUsed, handleFocus, headerRef, shopRef };
}
