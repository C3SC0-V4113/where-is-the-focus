import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, it } from 'vitest';

import { generateHeaders } from '../../scripts/csp-headers.mjs';

it('hashes inline scripts, styles and exact attribute values without duplicates', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'csp-headers-'));
  try {
    await writeFile(
      join(directory, '_headers'),
      "/*\n  X-Frame-Options: DENY\n  Content-Security-Policy: object-src 'none'\n"
    );
    await writeFile(
      join(directory, 'index.html'),
      '<script>const x = 1;</script><script>const x = 1;</script><style>p { color: red }</style><p style="color: &quot;red&quot;">x</p>'
    );
    await generateHeaders(directory);
    const output = await readFile(join(directory, '_headers'), 'utf8');
    const digest = (value: string) =>
      `'sha256-${createHash('sha256').update(value).digest('base64')}'`;
    for (const value of ['const x = 1;', 'p { color: red }', 'color: "red"']) {
      expect(output.split(digest(value))).toHaveLength(2);
    }
    expect(output).toContain("style-src-attr 'unsafe-hashes'");
    expect(output).not.toContain("'unsafe-inline'");
    expect(output.split(/\r?\n/).every((line) => line.length <= 2000)).toBe(true);
    expect(output.match(/Content-Security-Policy:/g)).toHaveLength(1);
    expect(output).toContain('X-Frame-Options: DENY');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

it.skipIf(!existsSync('dist/_headers'))(
  'matches the generated hashes to every built page',
  async () => {
    const headers = await readFile('dist/_headers', 'utf8');
    const line = headers.split(/\r?\n/).find((value) => value.includes('Content-Security-Policy:'));
    expect(line).toBeDefined();
    const directive = (name: string) =>
      line?.split('; ').find((part) => part.trimStart().startsWith(`${name} `)) ?? '';
    const digest = (value: string) =>
      `'sha256-${createHash('sha256').update(value).digest('base64')}'`;
    const expected = {
      'script-src': new Set<string>(),
      'style-src': new Set<string>(),
      'style-src-attr': new Set<string>(),
    };
    for (const file of [
      'dist/index.html',
      'dist/en/index.html',
      'dist/404.html',
      'dist/en/404.html',
    ]) {
      const document = new DOMParser().parseFromString(await readFile(file, 'utf8'), 'text/html');
      for (const element of document.querySelectorAll('script:not([src])'))
        expected['script-src'].add(digest(element.textContent ?? ''));
      for (const element of document.querySelectorAll('style'))
        expected['style-src'].add(digest(element.textContent ?? ''));
      for (const element of document.querySelectorAll('[style]'))
        expected['style-src-attr'].add(digest(element.getAttribute('style') ?? ''));
    }
    for (const [name, hashes] of Object.entries(expected)) {
      const actual = directive(name).match(/'sha256-[^']+'/g) ?? [];
      expect(actual).toEqual([...hashes].sort());
      expect(new Set(actual).size).toBe(actual.length);
    }
    expect(headers.split(/\r?\n/).every((value) => value.length <= 2000)).toBe(true);
    expect(headers.match(/Content-Security-Policy:/g)).toHaveLength(1);
  }
);
