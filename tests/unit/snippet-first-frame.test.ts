import { describe, expect, it } from 'vitest';

import { snippets } from '@/lib/focus/snippets';

// The code shown in the gallery must teach the same rule as the demos: focus appears complete on
// the first frame, and only leaving animates.
describe('gallery snippets show the first-frame rule', () => {
  it.each(['campo', 'nav', 'subrayador', 'visor', 'capa'] as const)(
    '%s switches its transition off when focused',
    (name) => {
      expect(snippets[name].css).toMatch(/transition: none/);
      expect(snippets[name].tw).toMatch(/transition-none|transition: none/);
    }
  );

  it('keeps the highlighter box complete on wrapped links, prefix included', () => {
    expect(snippets.subrayador.css).toContain('-webkit-box-decoration-break: clone');
    expect(snippets.subrayador.tw).toContain('box-decoration-clone');
  });
});
