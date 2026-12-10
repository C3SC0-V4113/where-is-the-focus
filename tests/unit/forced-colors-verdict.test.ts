import { describe, expect, it } from 'vitest';

import { getForcedColorsVerdict } from '@/lib/focus/forced-colors-verdict';

const examples = ['shadow-only', 'outline-shadow', 'background-only'] as const;

describe.each(examples)('Lab 4 %s verdict', (example) => {
  it.each([
    {
      simulated: false,
      expected: { state: 'ok', messageKey: 'normal' },
    },
    {
      simulated: true,
      expected:
        example === 'outline-shadow'
          ? { state: 'ok', messageKey: 'transparentOutline' }
          : { state: 'bad', messageKey: 'indicatorMissing' },
    },
  ] as const)(
    'maps simulation=$simulated to its result and localized message key',
    ({ simulated, expected }) => {
      expect(getForcedColorsVerdict(example, simulated)).toEqual(expected);
    }
  );
});
