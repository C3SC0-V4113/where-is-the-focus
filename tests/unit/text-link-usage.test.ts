import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const textLinkFile = join('src', 'components', 'common', 'text-link.tsx');

function filesIn(path: string): string[] {
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = join(path, entry.name);
    if (entry.isDirectory()) return filesIn(entryPath);
    return /\.(astro|tsx|ts|jsx|js|mdx)$/.test(entry.name) ? [entryPath] : [];
  });
}

// Each signal is checked on its own, across the whole file: the classes may sit in a const,
// a variable or a helper far from the `<a>` that uses them.
const signals = {
  // data-focus=marker, data-focus="marker", data-focus={'marker'}, data-focus={"marker"}
  dataFocusMarker: /data-focus\s*=\s*(?:\{\s*)?["'`]marker["'`]/,
  // The Marker's wrapped-line fill. specimen-button also uses focus-visible:bg-brand, so that is not a signal.
  boxDecorationClone: /focus-visible:box-decoration-clone/,
};

function hits(source: string) {
  return Object.entries(signals)
    .filter(([, pattern]) => pattern.test(source))
    .map(([name]) => name);
}

describe('the Marker lives only in TextLink', () => {
  const files = filesIn('src').filter((file) => file !== textLinkFile);

  it('scans components, layouts and pages', () => {
    expect(files.some((file) => file.startsWith(join('src', 'components')))).toBe(true);
    expect(files.some((file) => file.startsWith(join('src', 'layouts')))).toBe(true);
    expect(files.some((file) => file.startsWith(join('src', 'pages')))).toBe(true);
  });

  it('knows where the Marker really is', () => {
    expect(hits(readFileSync(textLinkFile, 'utf8'))).toEqual(['boxDecorationClone']);
  });

  it.each([
    ['data-focus="marker"', '<a data-focus="marker" href="/">x</a>'],
    ["data-focus='marker'", "<a data-focus='marker' href='/'>x</a>"],
    ['data-focus={"marker"}', '<a data-focus={"marker"} href="/">x</a>'],
    ["data-focus={'marker'}", "<a data-focus={'marker'} href='/'>x</a>"],
  ])('flags %s on its own', (_label, sample) => {
    expect(hits(sample)).toEqual(['dataFocusMarker']);
  });

  it.each([
    ['inline class', '<a class="focus-visible:box-decoration-clone" href="/">x</a>'],
    [
      'class in a const',
      'const linkClass = \'underline focus-visible:box-decoration-clone\';\n<a class={linkClass} href="/">x</a>',
    ],
  ])('flags focus-visible:box-decoration-clone on its own (%s)', (_label, sample) => {
    expect(hits(sample)).toEqual(['boxDecorationClone']);
  });

  it('ignores unrelated focus classes, such as the lab specimens', () => {
    expect(hits('focus-visible:bg-brand data-focus-release')).toEqual([]);
  });

  it('has no file under src with the Marker outside text-link', () => {
    const offenders = files.flatMap((file) =>
      hits(readFileSync(file, 'utf8')).map((name) => `${file}: ${name}`)
    );

    expect(offenders).toEqual([]);
  });
});
