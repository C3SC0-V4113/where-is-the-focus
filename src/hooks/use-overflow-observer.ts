import { useEffect } from 'react';

/**
 * Calls `measure` after layout whenever the targets, their parents, the window
 * or the loaded fonts change size. `getTargets` and `measure` must be stable.
 */
export function useOverflowObserver(
  getTargets: () => Array<HTMLElement | null>,
  measure: () => void
) {
  useEffect(() => {
    let mounted = true;
    let frame = 0;
    const measureAfterLayout = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(measure);
    };
    measureAfterLayout();
    window.addEventListener('resize', measureAfterLayout);
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measureAfterLayout);
    for (const target of getTargets()) {
      if (!target) continue;
      observer?.observe(target);
      if (target.parentElement) observer?.observe(target.parentElement);
    }
    const fonts = document.fonts;
    fonts?.addEventListener('loadingdone', measureAfterLayout);
    void fonts?.ready.then(() => {
      if (mounted) measureAfterLayout();
    });
    return () => {
      mounted = false;
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', measureAfterLayout);
      fonts?.removeEventListener('loadingdone', measureAfterLayout);
      observer?.disconnect();
    };
  }, [getTargets, measure]);
}
