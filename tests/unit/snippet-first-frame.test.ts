import { describe, expect, it } from 'vitest';

import { snippets } from '@/lib/focus/snippets';

// The code shown in the gallery must teach the same rule as the demos: focus appears complete on
// the first frame, and only leaving animates.
describe('gallery snippets show the first-frame rule', () => {
  it.each(['campo', 'nav', 'visor', 'capa'] as const)(
    '%s switches its transition off when focused',
    (name) => {
      expect(snippets[name].css).toMatch(/transition: none/);
      expect(snippets[name].tw).toMatch(/transition-none|transition: none/);
    }
  );

  it('shows the highlighter as a plain fill, with the clone declarations on the resting rule', () => {
    const { css, tw } = snippets.subrayador;
    expect(css + tw).not.toMatch(
      /background-clip|linear-gradient|text-transparent|transparent;\s*$/m
    );
    const resting = /a \{([^}]*)\}/.exec(css)![1]!;
    expect(resting).toContain('-webkit-box-decoration-break: clone');
    expect(resting).toContain('box-decoration-break: clone');
    expect(tw).toContain('box-decoration-clone');
    expect(tw).not.toContain('focus-visible:box-decoration');
  });
});
