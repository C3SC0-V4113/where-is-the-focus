import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const skillsRoot = 'skills';
const skillNames = readdirSync(skillsRoot).filter((entry) =>
  statSync(join(skillsRoot, entry)).isDirectory()
);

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

function parseFrontmatter(source: string) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(source);
  if (!match) return null;
  const fields = new Map<string, string>();
  for (const line of match[1]!.split('\n')) {
    const field = /^([a-z][a-z0-9-]*):\s*(.*)$/.exec(line);
    if (field) fields.set(field[1]!, field[2]!.trim());
  }
  return fields;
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
      expect(name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(name.length).toBeLessThanOrEqual(64);
      const description = fields!.get('description') ?? '';
      expect(description.length).toBeGreaterThan(0);
      expect(description.length).toBeLessThanOrEqual(1024);
    });

    it('keeps focus-review user-invoked only', () => {
      const fields = parseFrontmatter(readFileSync(skillFile, 'utf8'))!;
      expect(fields.get('disable-model-invocation')).toBe(
        name === 'focus-review' ? 'true' : undefined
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

  it('contains no leftover Spanish prose', () => {
    // Accented letters and inverted punctuation that English text never uses, plus common function words.
    const spanishCharacters = /[áéíóúñ¿¡]/i;
    const spanishWords =
      /\b(el|la|los|las|una|unos|del|con|para|por|sin|que|como|cuando|donde|más|solo|también|está|están|tiene|desde|entre|sobre|hasta|cada)\b/;
    const offenders: string[] = [];
    for (const file of markdownFiles(skillsRoot)) {
      stripCode(readFileSync(file, 'utf8'))
        .split('\n')
        .forEach((line, index) => {
          const text = line.replace(/https?:\/\/\S+/g, '');
          // Only whole lines of prose are checked: the arrow and typographic symbols are allowed.
          if (spanishCharacters.test(text) || spanishWords.test(text)) {
            offenders.push(`${file}:${index + 1}: ${line.trim().slice(0, 80)}`);
          }
        });
    }
    expect(offenders).toEqual([]);
  });
});

describe('repository publishing surface', () => {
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
      const manifest = JSON.parse(readFileSync(file, 'utf8')) as { name?: string };
      expect(manifest.name).toBe('focus');
    });
  });

  it('points the marketplace at paths that exist', () => {
    const marketplace = JSON.parse(readFileSync('.claude-plugin/marketplace.json', 'utf8')) as {
      plugins: { name: string; source: string }[];
    };
    expect(marketplace.plugins.length).toBeGreaterThan(0);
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
