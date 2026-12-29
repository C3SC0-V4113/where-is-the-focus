import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';
import { parse as loadYaml } from 'yaml';

const skillsRoot = 'skills';
const skillNames = readdirSync(skillsRoot).filter((entry) =>
  statSync(join(skillsRoot, entry)).isDirectory()
);

const canonicalMit = `MIT License

Copyright (c) 2026 Francisco Valle

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;

const expectedSkills = [
  'focus',
  'focus-composite',
  'focus-creative',
  'focus-design-system',
  'focus-forced-colors',
  'focus-indicator',
  'focus-management',
  'focus-not-obscured',
  'focus-review',
];

function markdownFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return markdownFiles(path);
    return path.endsWith('.md') ? [path] : [];
  });
}

function parseFrontmatter(source: string): Map<string, unknown> | null {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(source);
  if (!match) return null;
  const data = loadYaml(match[1]!);
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null;
  return new Map(Object.entries(data));
}

function stripCode(source: string) {
  return source.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
}

describe('published focus skills', () => {
  it('ships exactly the nine focus skills', () => {
    expect(skillNames.sort()).toEqual(expectedSkills);
  });

  describe.each(skillNames)('%s', (name) => {
    const skillFile = join(skillsRoot, name, 'SKILL.md');

    it('has a SKILL.md with valid frontmatter', () => {
      expect(existsSync(skillFile)).toBe(true);
      const fields = parseFrontmatter(readFileSync(skillFile, 'utf8'));
      expect(fields).not.toBeNull();
      expect(fields!.get('name')).toBe(name);
      expect(fields!.get('license')).toBe('MIT');
      expect(name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(name.length).toBeLessThanOrEqual(64);
      const description = fields!.get('description');
      expect(typeof description).toBe('string');
      expect((description as string).length).toBeGreaterThan(0);
      expect((description as string).length).toBeLessThanOrEqual(1024);
    });

    it('keeps focus-review user-invoked only', () => {
      const fields = parseFrontmatter(readFileSync(skillFile, 'utf8'))!;
      expect(fields.get('disable-model-invocation')).toBe(
        name === 'focus-review' ? true : undefined
      );
    });
  });

  it('links only to files that exist', () => {
    const broken: string[] = [];
    for (const file of markdownFiles(skillsRoot)) {
      const prose = stripCode(readFileSync(file, 'utf8'));
      for (const match of prose.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
        const target = match[1]!;
        if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#')) continue;
        const path = resolve(dirname(file), target.split('#')[0]!);
        if (!existsSync(path)) broken.push(`${file} -> ${target}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('references only reference files that exist', () => {
    const missing: string[] = [];
    // The core skill describes the references every other skill loads, so it is not checked here.
    for (const name of skillNames.filter((entry) => entry !== 'focus')) {
      const skillFile = join(skillsRoot, name, 'SKILL.md');
      for (const match of readFileSync(skillFile, 'utf8').matchAll(/references\/[\w-]+\.md/g)) {
        if (!existsSync(join(skillsRoot, name, match[0]))) missing.push(`${name}: ${match[0]}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('names only sibling skills that exist', () => {
    // Utility and token names that merely start with "focus-".
    const cssNames = new Set(['focus-ring', 'focus-viewfinder', 'focus-visible']);
    const unknown: string[] = [];
    for (const file of markdownFiles(skillsRoot)) {
      for (const match of readFileSync(file, 'utf8').matchAll(/`(focus(?:-[a-z]+)+)`/g)) {
        if (!skillNames.includes(match[1]!) && !cssNames.has(match[1]!))
          unknown.push(`${file}: ${match[1]}`);
      }
    }
    expect(unknown).toEqual([]);
  });

  it('contains no leftover Spanish, in prose or in code', () => {
    // Accented letters and inverted punctuation never appear in the English text or its examples.
    const spanishCharacters = /[áéíóúñü¿¡]/i;
    const spanishWords =
      /\b(el|la|los|las|una|unos|del|con|para|por|sin|que|como|cuando|donde|más|solo|también|está|están|tiene|desde|entre|sobre|hasta|cada|de|en|es|se|al|lo|su|y)\b/;
    const offenders: string[] = [];
    for (const file of markdownFiles(skillsRoot)) {
      const source = readFileSync(file, 'utf8');
      source.split('\n').forEach((line, index) => {
        if (spanishCharacters.test(line))
          offenders.push(`${file}:${index + 1}: ${line.trim().slice(0, 80)}`);
      });
      // Prose and inline code: fenced blocks are only checked for accents above, because identifiers there are free-form.
      source
        .replace(/```[\s\S]*?```/g, (block) => block.replace(/[^\n]/g, ''))
        .split('\n')
        .forEach((line, index) => {
          const text = line.replace(/https?:\/\/\S+/g, '');
          if (spanishWords.test(text))
            offenders.push(`${file}:${index + 1}: ${line.trim().slice(0, 80)}`);
        });
    }
    expect(offenders).toEqual([]);
  });

  it('gives every example link a destination and a name', () => {
    const offenders: string[] = [];
    let links = 0;
    for (const file of markdownFiles(skillsRoot)) {
      for (const block of readFileSync(file, 'utf8').matchAll(/```html\n([\s\S]*?)```/g)) {
        for (const link of block[1]!.matchAll(
          /<a(?=[\s>])((?:"[^"]*"|[^">])*)>([\s\S]*?)<\/a\s*>/g
        )) {
          links += 1;
          const name = link[2]!.replace(
            /<img(?:"[^"]*"|[^">])*>/g,
            (image) => /alt="([^"]*)"/.exec(image)?.[1] ?? ''
          );
          if (!/\shref="[^"…]+"/.test(link[1]!)) offenders.push(`${file}: no href`);
          if (!/\p{L}/u.test(name.replace(/<(?:"[^"]*"|[^">])*>/g, '')))
            offenders.push(`${file}: no name`);
        }
      }
    }
    expect(links).toBeGreaterThan(10);
    expect(offenders).toEqual([]);
  });

  it('ships no internal notes or unprefixed outline-hidden examples', () => {
    const offenders: string[] = [];
    for (const file of markdownFiles(skillsRoot)) {
      const source = readFileSync(file, 'utf8');
      if (/TODO|FIXME|phase \d+/i.test(source)) offenders.push(`${file}: internal note`);
      // A bare outline-hidden paints a system outline on the control at rest in forced colors.
      for (const match of source.matchAll(/class="([^"]*)"/g)) {
        const tokens = match[1]!.split(/\s+/);
        if (tokens.includes('outline-hidden')) offenders.push(`${file}: bare outline-hidden`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe('focus-creative patterns', () => {
  const read = (file: string) => readFileSync(join(skillsRoot, 'focus-creative', file), 'utf8');
  const sections = (source: string) =>
    source
      .split(/^## (?=\d+\. )/m)
      .slice(1)
      .map((section) => ({ title: section.split('\n')[0]!, body: section }));

  it('has no pattern in the CSS reference that animates its entrance', () => {
    const offenders = sections(read('references/css.md'))
      .filter(({ body }) => {
        const code = (body.match(/```css\n[\s\S]*?```/g) ?? []).join('\n');
        const animated = [...code.matchAll(/transition:(?!\s*none)[^;]+;/g)].length;
        // Every animated transition needs its own focused rule that switches it off.
        const off = [...code.matchAll(/:focus[^{}]*\{[^}]*transition:\s*none/g)].length;
        return animated > off;
      })
      .map(({ title }) => title);
    expect(offenders).toEqual([]);
  });

  it('has no pattern in the Tailwind reference that animates its entrance', () => {
    const animatedToken = /^(?:[\w-]+:)*transition(?:-(?!none$)[\w[\]-]+)?$/;
    const offenders: string[] = [];
    for (const { title, body } of sections(read('references/tailwind.md'))) {
      for (const match of body.matchAll(/class="([^"]*)"/g)) {
        const tokens = match[1]!.split(/\s+/).filter(Boolean);
        const animated = tokens.filter(
          (token) => animatedToken.test(token) && !token.includes('motion-reduce')
        );
        const off = tokens.filter((token) =>
          /focus[\w-]*:(?:[\w-]+:)*transition-none$/.test(token)
        );
        // Each element with a transition class needs a focused variant that switches it off.
        if (animated.length > 0 && off.length === 0)
          offenders.push(`${title}: ${match[1]!.trim().slice(0, 60)}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('keeps the marked row from moving the text', () => {
    for (const file of ['references/css.md', 'references/tailwind.md']) {
      const row = sections(read(file)).find(({ title }) => /Marked row/.test(title))!;
      const code = row.body.match(/```[\s\S]*?```/g)!.join('\n');
      expect(code).not.toMatch(/font-weight|font-bold|focus-visible:font-/);
      expect(code).toMatch(/visibility:\s*hidden|before:invisible/);
    }
  });

  it('builds the highlighter as a plain fill that never mixes text-clipped layers', () => {
    const css = sections(read('references/css.md')).find(({ title }) => /Highlighter/.test(title))!;
    const tailwind = sections(read('references/tailwind.md')).find(({ title }) =>
      /Highlighter/.test(title)
    )!;
    for (const code of [css, tailwind].map(({ body }) =>
      body.match(/```[\s\S]*?```/g)!.join('\n')
    )) {
      expect(code).not.toMatch(
        /background-clip|\)\s*0 0\s*\/|\[background-clip|text-transparent|color:\s*transparent/
      );
    }
    // The clone declarations, prefix included, sit on the resting rule so focus moves nothing.
    const resting = /\na \{([^}]*)\}/.exec(css.body)![1]!;
    expect(resting).toMatch(
      /-webkit-box-decoration-break:\s*clone;\s*box-decoration-break:\s*clone/
    );
    const focused = /a:focus-visible \{([^}]*)\}/.exec(css.body)![1]!;
    expect(focused).not.toMatch(/box-decoration/);
    expect(tailwind.body).toMatch(
      /class="[^"]*\bbox-decoration-clone\b(?![^"]*focus-visible:box-decoration)[^"]*"/
    );
  });
});

describe('shadcn focus reference', () => {
  const source = readFileSync('skills/focus-indicator/references/shadcn.md', 'utf8');

  it('recommends editing the components and documents the unlayered global rule as an alternative', () => {
    const rule = /```css\n\/\* route B: globals\.css, outside any @layer \*\/\n([\s\S]*?)```/.exec(
      source
    );
    expect(rule).not.toBeNull();
    expect(rule![1]).toMatch(/\[data-slot\][^{]*:focus-visible/);
    expect(rule![1]).toMatch(/transition:\s*none/);
    expect(rule![1]).not.toMatch(/@layer/);
    // Editing the components is the recommended route; the global rule is the documented alternative.
    expect(source).toMatch(/^## 2\. Route A: edit the components \(recommended\)/m);
    expect(source).toMatch(/^## 3\. Route B: one global rule/m);
    expect(source.indexOf('## 2. Route A: edit the components')).toBeLessThan(
      source.indexOf('## 3. Route B: one global rule')
    );
    expect(source).toMatch(/^## Choose one route/m);
    const route = /```css\n\/\* route A: globals\.css \*\/\n([\s\S]*?)```/.exec(source);
    expect(route).not.toBeNull();
    expect(route![1]).toMatch(/@layer base[\s\S]*:focus-visible/);
    for (const name of [
      'button',
      'invalid',
      'tab',
      'tab-new-york',
      'tab-line',
      'slider',
      'menu-item',
      'input-group-invalid',
    ]) {
      expect(source).toContain(`<!-- focus-case: ${name} -->`);
    }
    // The ring goes on the parent where focus lands on a different element, and the opt-out cancels the component's own ring and transition.
    // The parent selectors sit in their own rule, so a browser without :has() keeps the main ring.
    const blocks = rule![1]!.split(/\n(?=\/\* \d\. )/).filter((block) => block.startsWith('/*'));
    const withHas = blocks.filter((block) => block.includes(':has('));
    expect(withHas).toHaveLength(1);
    expect(blocks[0]).not.toContain(':has(');
    for (const slot of ['input-group-control', 'command-input', 'combobox-chip-input']) {
      expect(blocks[0]).toContain(`[data-slot='${slot}']`);
      expect(withHas[0]).toContain(`[data-slot='${slot}']:focus-visible`);
    }
    // Menu items and menubar triggers get an inner ring and a forced-colors outline; a bare listbox is not excluded.
    expect(rule![1]).toMatch(/\[role\^='menuitem'\][^{]*\{[^}]*inset 0 0 0 2px var\(--ring\)/);
    expect(rule![1]).toMatch(/@media \(forced-colors: active\)[\s\S]*Highlight/);
    expect(rule![1]).not.toContain("[role='listbox']");
    expect(rule![1]).toMatch(/slider-thumb/);
    // A suffix match would also exclude the focusable tab panel (tabs-content).
    expect(rule![1]).not.toMatch(/\$=/);
    expect(rule![1]).toContain("[data-slot='dialog-content']");
    expect(source).toContain('focus-visible:ring-0 focus-visible:transition-none');
    expect(source).toMatch(/Tailwind v3/);
  });
});

describe('repository publishing surface', () => {
  it('ships the canonical MIT text in skills/ and in every skill directory', () => {
    const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();
    const files = [
      'skills/LICENSE',
      ...skillNames.map((name) => join(skillsRoot, name, 'LICENSE')),
    ];
    const wrong = files.filter(
      (file) =>
        !existsSync(file) || normalize(readFileSync(file, 'utf8')) !== normalize(canonicalMit)
    );
    expect(wrong).toEqual([]);
    const shared = readFileSync('skills/LICENSE', 'utf8');
    for (const name of skillNames) {
      expect(readFileSync(join(skillsRoot, name, 'LICENSE'), 'utf8')).toBe(shared);
    }
  });

  it('keeps the license scoped to the skills and consistent in the manifests', () => {
    expect(existsSync('LICENSE')).toBe(false);
    expect(existsSync('LICENSE.md')).toBe(false);
    const rootPackage = JSON.parse(readFileSync('package.json', 'utf8')) as Record<string, unknown>;
    expect('license' in rootPackage).toBe(false);
    const plugin = JSON.parse(readFileSync('.claude-plugin/plugin.json', 'utf8')) as {
      license?: unknown;
    };
    const marketplace = JSON.parse(
      readFileSync('.claude-plugin/marketplace.json', 'utf8')
    ) as Record<string, unknown>;
    expect(plugin.license).toBe('MIT');
    // Only checked when declared; an explicit null or any other value fails.
    expect('license' in marketplace ? marketplace.license : 'MIT').toBe('MIT');
  });

  it('has no SKILL.md at the repository root, which would hide every skill under skills/', () => {
    expect(existsSync('SKILL.md')).toBe(false);
  });

  it('only vendors third-party agent skills that skills-lock.json lists', () => {
    const lock = JSON.parse(readFileSync('skills-lock.json', 'utf8')) as {
      skills: Record<string, unknown>;
    };
    const vendored = readdirSync('.agents/skills').filter((entry) =>
      statSync(join('.agents/skills', entry)).isDirectory()
    );
    expect(vendored.filter((name) => !(name in lock.skills))).toEqual([]);
  });

  it('does not let a vendored skill shadow a published one', () => {
    const lock = JSON.parse(readFileSync('skills-lock.json', 'utf8')) as {
      skills: Record<string, unknown>;
    };
    expect(Object.keys(lock.skills).filter((name) => skillNames.includes(name))).toEqual([]);
  });

  describe.each(['.claude-plugin/plugin.json', '.claude-plugin/marketplace.json'])('%s', (file) => {
    it('is valid JSON with a name', () => {
      const manifest = JSON.parse(readFileSync(file, 'utf8')) as {
        name?: string;
        owner?: { name?: string };
        author?: { name?: string };
      };
      expect(manifest.name).toBe('focus');
      expect((manifest.owner ?? manifest.author)?.name).toBeTruthy();
    });
  });

  it('points the marketplace at paths that exist', () => {
    const marketplace = JSON.parse(readFileSync('.claude-plugin/marketplace.json', 'utf8')) as {
      plugins: { name: string; source: string }[];
    };
    expect(marketplace.plugins.map((plugin) => plugin.name)).toContain('focus');
    for (const plugin of marketplace.plugins) {
      expect(plugin.source.startsWith('./')).toBe(true);
      const root = resolve(plugin.source);
      expect(existsSync(root)).toBe(true);
      expect(relative(resolve('.'), root)).toBe('');
      expect(existsSync(join(root, 'skills'))).toBe(true);
    }
  });

  it('describes the plugin in English with the project homepage', () => {
    const plugin = JSON.parse(readFileSync('.claude-plugin/plugin.json', 'utf8')) as {
      description: string;
      homepage: string;
      repository: string;
      version: string;
    };
    expect(plugin.homepage).toBe('https://where-is-the-focus.cescovalledev.workers.dev');
    expect(plugin.repository).toContain('C3SC0-V4113/where-is-the-focus');
    expect(plugin.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(plugin.description).not.toMatch(/[áéíóúñ]/i);
  });
});
