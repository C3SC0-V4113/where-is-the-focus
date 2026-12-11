import { render as renderReact } from '@testing-library/react';
import { afterEach } from 'vitest';

import type { RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';

const unmounts: Array<() => void> = [];
afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount());
});

export function render(ui: ReactElement, options?: RenderOptions) {
  const view = renderReact(ui, options);
  unmounts.push(view.unmount);
  return view;
}
