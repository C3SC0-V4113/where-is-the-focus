import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { parseThemeColors, readThemeColors } from '../../src/lib/theme-color';

// Vitest does not serve CSS through ?raw, so read the file the same way the build sees it.
const globalCss = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

describe('parseThemeColors', () => {
  it('reads the light and dark tokens from global.css', () => {
    const colors = parseThemeColors(globalCss);
    expect(colors.light).toMatch(/^#[0-9a-f]{6}$/i);
    expect(colors.dark).toMatch(/^#[0-9a-f]{6}$/i);
    expect(colors.light).not.toBe(colors.dark);
  });

  it('reads the same values through the build-time helper', () => {
    expect(readThemeColors()).toEqual(parseThemeColors(globalCss));
  });

  it('reads each value from its own block', () => {
    expect(
      parseThemeColors(
        ':root {\n  --theme-color: #111111;\n}\n.dark {\n  --theme-color: #222222;\n}'
      )
    ).toEqual({ light: '#111111', dark: '#222222' });
  });

  it('fails loudly when a token is missing', () => {
    expect(() => parseThemeColors(':root { --x: 1; }\n.dark { --y: 2; }')).toThrow(/theme-color/);
  });
});
