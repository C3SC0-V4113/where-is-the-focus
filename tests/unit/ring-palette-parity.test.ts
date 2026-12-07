import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { ringPalette } from '@/lib/focus/ring-verdict';

const focusCss = readFileSync(join(process.cwd(), 'src/styles/focus.css'), 'utf8');
const globalCss = readFileSync(join(process.cwd(), 'src/styles/global.css'), 'utf8');
const cssColor = (color: readonly number[]) => `oklch(${color.join(' ')})`;

describe('Lab 2 palette parity', () => {
  it('keeps the scoped CSS palette and two theme registrations aligned with TypeScript', () => {
    const stage = focusCss.match(/\[data-lab-ring-stage\]\s*\{([^}]+)\}/)?.[1] ?? '';
    const theme = focusCss.match(/@theme\s*\{([^}]+)\}/)?.[1] ?? '';
    const declarations = {
      '--lab-ring-bg-light': ringPalette.backgrounds.light,
      '--lab-ring-bg-dark': ringPalette.backgrounds.dark,
      '--lab-ring-blue': ringPalette.ring.blue,
      '--lab-ring-photo-1': ringPalette.backgrounds.photo[0],
      '--lab-ring-photo-2': ringPalette.backgrounds.photo[1],
      '--lab-ring-photo-3': ringPalette.backgrounds.photo[2],
      '--lab-ring-photo-4': ringPalette.backgrounds.photo[3],
      '--lab-ring-pastel': ringPalette.ring.pastel,
    };

    for (const [name, color] of Object.entries(declarations)) {
      expect(stage).toContain(`${name}: ${cssColor(color!)};`);
    }
    expect(stage).toContain('--lab-ring-ink: var(--color-specimen-ink);');
    expect(stage).toContain('--lab-ring-white: var(--color-specimen-paper);');
    expect(stage).not.toContain('--lab-ring-bg-brand:');
    expect(focusCss).toContain(
      "[data-lab-ring-stage][data-bg='brand'] {\n    background: var(--lab-ring-blue);"
    );
    expect(theme).toContain(`--color-specimen-ink: ${cssColor(ringPalette.specimen.ink)};`);
    expect(theme).toContain(`--color-specimen-paper: ${cssColor(ringPalette.specimen.paper)};`);
    expect(theme.match(/--color-/g)).toHaveLength(2);
    expect(focusCss.indexOf('@theme')).toBeLessThan(focusCss.indexOf('@layer components'));
    expect(globalCss).not.toMatch(/--(?:color-)?lab-/);
  });
});
