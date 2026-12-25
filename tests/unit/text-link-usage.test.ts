import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const textLinkFile = join('src', 'components', 'common', 'text-link.tsx');

function filesIn(path: string): string[] {
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = join(path, entry.name);
    if (entry.isDirectory()) return filesIn(entryPath);
    return /\.(astro|tsx)$/.test(entry.name) ? [entryPath] : [];
  });
}

/** Every opening `<a ...>` tag in a source file, with attributes that may span lines. */
function anchorTags(source: string) {
  return (
    source.match(/<a(?=[\s>])(?:[^>"'{}]|"[^"]*"|'[^']*'|\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})*>/g) ?? []
  );
}

const markerSignals = [
  /data-focus=["']marker["']/,
  /focus-visible:bg-brand/,
  /focus-visible:box-decoration-clone/,
];

describe('the Marker lives only in TextLink', () => {
  const files = filesIn(join('src', 'components')).filter((file) => file !== textLinkFile);

  it('scans the component sources', () => {
    expect(files.length).toBeGreaterThan(30);
  });

  it('finds the raw anchors it is supposed to inspect', () => {
    const tags = files.flatMap((file) => anchorTags(readFileSync(file, 'utf8')));

    expect(tags.length).toBeGreaterThan(3);
  });

  it('flags a raw anchor that carries marker classes or data-focus="marker"', () => {
    const offender = '<a data-focus="marker" class="focus-visible:bg-brand" href="/">x</a>';

    expect(
      anchorTags(offender).some((tag) => markerSignals.some((signal) => signal.test(tag)))
    ).toBe(true);
  });

  it('has no raw anchor outside text-link with marker classes or data-focus="marker"', () => {
    const offenders = files.flatMap((file) =>
      anchorTags(readFileSync(file, 'utf8'))
        .filter((tag) => markerSignals.some((signal) => signal.test(tag)))
        .map((tag) => `${file}: ${tag.slice(0, 80)}`)
    );

    expect(offenders).toEqual([]);
  });
});
