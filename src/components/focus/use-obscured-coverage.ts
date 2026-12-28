import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  type FocusEvent,
} from 'react';

import { nextFrame } from '@/lib/focus/next-frame';
import { getObscuredCoverage, getSafeScrollTop } from '@/lib/focus/obscured-geometry';
import { initialObscuredLabState, obscuredLabReducer } from '@/lib/focus/obscured-lab-state';

interface Options {
  scrollPadding: boolean;
}

function readCoverage(target: HTMLAnchorElement, header: HTMLElement, banner: HTMLElement) {
  return getObscuredCoverage(
    target.getBoundingClientRect(),
    header.getBoundingClientRect(),
    banner.getBoundingClientRect()
  );
}

function scrollShopToRespectPadding(shop: HTMLDivElement, target: HTMLAnchorElement) {
  const style = getComputedStyle(shop);
  const nextScrollTop = getSafeScrollTop(
    {
      top: shop.getBoundingClientRect().top,
      clientTop: shop.clientTop,
      clientHeight: shop.clientHeight,
      scrollHeight: shop.scrollHeight,
      scrollTop: shop.scrollTop,
      paddingTop: Number.parseFloat(style.scrollPaddingTop),
      paddingBottom: Number.parseFloat(style.scrollPaddingBottom),
    },
    target.getBoundingClientRect()
  );
  if (nextScrollTop === null) return false;
  shop.scrollTop = nextScrollTop;
  return true;
}

export function useObscuredCoverage({ scrollPadding }: Options) {
  const headerRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const shopRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const announcedRef = useRef<{ target: HTMLAnchorElement; name: string } | null>(null);
  const [state, dispatch] = useReducer(obscuredLabReducer, initialObscuredLabState);

  useEffect(() => () => controllerRef.current?.abort(), []);

  // Keep the scroll padding equal to the measured sticky bars (plus 8px), so larger text cannot hide targets.
  useLayoutEffect(() => {
    const shop = shopRef.current;
    const header = headerRef.current;
    const banner = bannerRef.current;
    if (!shop || !header || !banner) return;
    const update = () => {
      shop.style.setProperty('--header-h', `${header.offsetHeight + 8}px`);
      shop.style.setProperty('--banner-h', `${banner.offsetHeight + 8}px`);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    observer.observe(banner);
    return () => observer.disconnect();
  }, []);

  const handleFocus = useCallback(
    async (event: FocusEvent<HTMLAnchorElement>, name: string) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      const { signal } = controller;
      const target = event.currentTarget;
      announcedRef.current = null;
      dispatch({ type: 'focus' });

      await nextFrame(signal);
      if (signal.aborted) return;
      await nextFrame(signal);
      if (signal.aborted || document.activeElement !== target) return;

      const header = headerRef.current;
      const banner = bannerRef.current;
      const shop = shopRef.current;
      if (!header || !banner || !shop) return;

      const initialCoverage = readCoverage(target, header, banner);
      // Firefox bug 2097414: sequential focus can leave sticky content covering a target.
      // https://bugzilla.mozilla.org/show_bug.cgi?id=2097414
      const moved =
        scrollPadding &&
        initialCoverage.status !== 'complete' &&
        scrollShopToRespectPadding(shop, target);
      if (moved) {
        dispatch({ type: 'fallback-used' });
        await nextFrame(signal);
      }

      if (signal.aborted || document.activeElement !== target) return;
      announcedRef.current = { target, name };
      dispatch({
        type: 'announce',
        announcement: { name, status: readCoverage(target, header, banner).status },
      });
    },
    [scrollPadding]
  );

  // A slow browser can finish scrolling the target into view after it was measured, and people can
  // scroll while it keeps focus. Measure again so the message always matches what is on screen.
  const handleScroll = useCallback(() => {
    const header = headerRef.current;
    const banner = bannerRef.current;
    const announced = announcedRef.current;
    if (!header || !banner || !announced || document.activeElement !== announced.target) return;
    const { status } = readCoverage(announced.target, header, banner);
    dispatch({ type: 'announce', announcement: { name: announced.name, status } });
  }, []);

  return {
    announcement: state.announcement,
    bannerRef,
    fallbackUsed: state.fallbackUsed,
    handleFocus,
    handleScroll,
    headerRef,
    shopRef,
  };
}
