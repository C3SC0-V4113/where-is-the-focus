import type { RingBackground, RingColor, RingStyle } from './ring-verdict';

export interface RingLabState {
  style: RingStyle;
  color: RingColor;
  background: RingBackground;
  width: number;
  offset: number;
}

export const RING_DEFAULTS: RingLabState = {
  style: 'solid',
  color: 'blue',
  background: 'light',
  width: 3,
  offset: 3,
};

export const RING_RANGES = {
  width: { min: 1, max: 6, step: 1 },
  offset: { min: 0, max: 8, step: 1 },
} as const;

export type RingLabAction =
  | { type: 'style'; value: RingStyle }
  | { type: 'color'; value: RingColor }
  | { type: 'background'; value: RingBackground }
  | { type: 'width'; value: number }
  | { type: 'offset'; value: number };

export function ringLabReducer(state: RingLabState, action: RingLabAction): RingLabState {
  switch (action.type) {
    case 'style':
      return { ...state, style: action.value };
    case 'color':
      return { ...state, color: action.value };
    case 'background':
      return { ...state, background: action.value };
    case 'width':
      return { ...state, width: action.value };
    case 'offset':
      return { ...state, offset: action.value };
  }
}
