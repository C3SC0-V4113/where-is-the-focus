import { useCallback, useState } from 'react';

import {
  getForcedColorsVerdict,
  type ForcedColorsExample,
} from '@/lib/focus/forced-colors-verdict';

export function useForcedColorsLab() {
  const [simulated, setSimulated] = useState(false);
  const [focusedExample, setFocusedExample] = useState<ForcedColorsExample | null>(null);
  const focus = useCallback((example: ForcedColorsExample) => setFocusedExample(example), []);
  const verdict = focusedExample ? getForcedColorsVerdict(focusedExample, simulated) : null;

  return { simulated, setSimulated, focusedExample, focus, verdict };
}
