import { createHash } from 'node:crypto';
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

it.each([
  ['wrong scope', '/private/*\n  Content-Security-Policy: old\n'],
  ['indented rule changes scope', '/*\n  /private/*\n  Content-Security-Policy: old\n'],
  ['duplicate CSP', '/*\n  Content-Security-Policy: one\n  Content-Security-Policy: two\n'],
  [
    'too many rules',
    Array.from({ length: 100 }, (_, i) => `/path${i}\n  X-Test: ok\n`).join('') +
      '/*\n  Content-Security-Policy: old\n',
  ],
  [
    'too many indented rules',
    Array.from({ length: 100 }, (_, i) => `  /path${i}\n  X-Test: ok\n`).join('') +
      '/*\n  Content-Security-Policy: old\n',
  ],
  ['line too long', `/*\n  X-Test: ${'x'.repeat(2000)}\n  Content-Security-Policy: old\n`],
])('rejects invalid _headers: %s', async (_name, template) => {
  const directory = await mkdtemp(join(tmpdir(), 'csp-headers-'));
  try {
    await writeFile(join(directory, '_headers'), template);
    await writeFile(join(directory, 'index.html'), '<p>hello</p>');
    await expect(generateHeaders(directory)).rejects.toThrow();
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

it('accepts 100 rules with a URL-like comment', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'csp-headers-'));
  try {
    const rules = Array.from({ length: 99 }, (_, i) => `/path${i}\n  X-Test: ok\n`).join('');
    await writeFile(
      join(directory, '_headers'),
      `${rules}#https://example.com/docs\n/*\n  Content-Security-Policy: old\n`
    );
    await writeFile(join(directory, 'index.html'), '<p>hello</p>');
    await expect(generateHeaders(directory)).resolves.toBeUndefined();
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
