import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

// src/components/ui stays as the shadcn CLI delivers it. Focus, transition and forced-colors fixes
// live in src/styles/focus.css (keyed by data-slot) or in our own components, so a CLI update never
// erases them. These checks fail when a site-specific utility, token or import creeps back in.
const uiDirectory = join(process.cwd(), 'src/components/ui');
const files = readdirSync(uiDirectory)
  .filter((name) => name.endsWith('.tsx'))
  .map((name) => ({ name, source: readFileSync(join(uiDirectory, name), 'utf8') }));

const siteSpecific = [
  { label: 'focus-ring utility', pattern: /\bfocus-ring\b/ },
  { label: 'focus-corners utility', pattern: /\bfocus-corners\b/ },
  { label: 'transition-surface utility', pattern: /\btransition-surface\b/ },
  { label: 'forced-colors variant', pattern: /forced-colors:/ },
  { label: 'not-focus-visible variant', pattern: /not-focus-visible:/ },
  { label: 'data-focus gesture attribute', pattern: /data-focus\b/ },
  { label: 'accordion focus corner markup', pattern: /accordion-focus-corner/ },
  { label: 'lab utilities', pattern: /\blab-hc-/ },
  {
    label: 'site color tokens',
    pattern:
      /\b(?:bg|text|border|ring|outline|fill|stroke|decoration|shadow|inset-ring)-(?:brand|success|warning|specimen|code-(?:bg|fg|dim|hi)|destructive-(?:text|muted))/,
  },
];

describe('src/components/ui', () => {
  it('holds the shadcn primitives', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  describe.each(files)('$name', ({ source }) => {
    it.each(siteSpecific)('has no $label', ({ pattern }) => {
      expect(source).not.toMatch(pattern);
    });
  });

  it.each(files)(
    '$name imports only from shadcn dependencies and other primitives',
    ({ source }) => {
      const specifiers = [...source.matchAll(/^import .* from '([^']+)';$/gm)].map(
        (match) => match[1]!
      );
      for (const specifier of specifiers) {
        expect(specifier).toMatch(
          /^(?:@base-ui\/react(?:\/.*)?|class-variance-authority|cn|lucide-react|react|@\/lib\/utils|@\/components\/ui\/[a-z-]+)$/
        );
      }
    }
  );
});
