import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface ThemeColors {
  light: string;
  dark: string;
}

const readToken = (css: string, selector: RegExp): string => {
  const block = selector.exec(css)?.[1] ?? '';
  const value = /--theme-color:\s*([^;]+);/.exec(block)?.[1]?.trim();
  if (!value) {
    throw new Error(`Missing --theme-color token for ${selector}`);
  }
  return value;
};

/** Reads the per-theme `--theme-color` tokens from global.css so the HTML never hardcodes them. */
export function parseThemeColors(css: string): ThemeColors {
  return {
    light: readToken(css, /(?:^|\n):root\s*\{([^}]*)\}/),
    dark: readToken(css, /(?:^|\n)\.dark\s*\{([^}]*)\}/),
  };
}

/**
 * Build-time reader (pages are prerendered). A `?raw` import of global.css would stop Vite from
 * emitting the stylesheet, so the file is read from disk instead.
 */
export function readThemeColors(): ThemeColors {
  return parseThemeColors(readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8'));
}
