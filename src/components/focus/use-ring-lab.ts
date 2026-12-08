import { useCallback, useReducer } from 'react';

import { RING_DEFAULTS, ringLabReducer } from '@/lib/focus/ring-lab-state';

import type { RingBackground, RingColor, RingStyle } from '@/lib/focus/ring-verdict';

export function useRingLab() {
  const [state, dispatch] = useReducer(ringLabReducer, RING_DEFAULTS);
  const setStyle = useCallback((value: RingStyle) => dispatch({ type: 'style', value }), []);
  const setColor = useCallback((value: RingColor) => dispatch({ type: 'color', value }), []);
  const setBackground = useCallback(
    (value: RingBackground) => dispatch({ type: 'background', value }),
    []
  );
  const setWidth = useCallback((value: number) => dispatch({ type: 'width', value }), []);
  const setOffset = useCallback((value: number) => dispatch({ type: 'offset', value }), []);

  return {
    state,
    colorsDisabled: state.style === 'double',
    setStyle,
    setColor,
    setBackground,
    setWidth,
    setOffset,
  };
}
