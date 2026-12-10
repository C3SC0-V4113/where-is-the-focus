export type ForcedColorsExample = 'shadow-only' | 'outline-shadow' | 'background-only';

export type ForcedColorsMessageKey = 'normal' | 'transparentOutline' | 'indicatorMissing';

export interface ForcedColorsVerdict {
  state: 'ok' | 'bad';
  messageKey: ForcedColorsMessageKey;
}

export function getForcedColorsVerdict(
  example: ForcedColorsExample,
  simulated: boolean
): ForcedColorsVerdict {
  if (!simulated) return { state: 'ok', messageKey: 'normal' };
  if (example === 'outline-shadow') return { state: 'ok', messageKey: 'transparentOutline' };
  return { state: 'bad', messageKey: 'indicatorMissing' };
}
