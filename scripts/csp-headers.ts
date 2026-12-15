import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { JSDOM } from 'jsdom';

import type { AstroIntegration } from 'astro';

const hash = (value: string) => `'sha256-${createHash('sha256').update(value).digest('base64')}'`;

async function htmlFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? htmlFiles(path) : entry.name.endsWith('.html') ? [path] : [];
    })
  );
  return files.flat();
}

export async function generateHeaders(directory: string): Promise<void> {
  const scripts = new Set<string>();
  const styles = new Set<string>();
  const attributes = new Set<string>();
  const files = await htmlFiles(directory);
  if (!files.length) throw new Error('Cannot generate CSP: no HTML files were built');
  for (const file of files) {
    const dom = new JSDOM(await readFile(file, 'utf8'));
    const document = dom.window.document;
    for (const element of document.querySelectorAll('script:not([src])'))
      scripts.add(hash(element.textContent!));
    for (const element of document.querySelectorAll('style'))
      styles.add(hash(element.textContent!));
    for (const element of document.querySelectorAll('[style]'))
      attributes.add(hash(element.getAttribute('style')!));
    dom.window.close();
  }
  const policy = [
    "default-src 'self'",
    `script-src 'self' ${[...scripts].sort().join(' ')}`,
    "script-src-attr 'none'",
    `style-src 'self' ${[...styles].sort().join(' ')}`,
    `style-src-attr 'unsafe-hashes' ${[...attributes].sort().join(' ')}`,
    "font-src 'self'",
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
  const template = await readFile(join(directory, '_headers'), 'utf8');
  const lines = template
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
  const isRule = (line: string) => /^(?:[^\s]+:\/\/|\/)/.test(line);
  const rules = lines.filter(isRule);
  if (rules.length > 100) throw new Error('Cloudflare _headers exceeds 100 rules');
  let currentRule: string | undefined;
  let cspRule: string | undefined;
  for (const line of lines) {
    if (isRule(line)) currentRule = line;
    else if (/^Content-Security-Policy:/i.test(line)) cspRule = currentRule;
  }
  if (rules.filter((rule) => rule === '/*').length !== 1 || cspRule !== '/*')
    throw new Error('Expected CSP under a single global /* rule');
  const pattern = /^[ \t]*Content-Security-Policy:.*$/gim;
  if ([...template.matchAll(pattern)].length !== 1) throw new Error('Expected one CSP in _headers');
  const result = template.replace(pattern, `  Content-Security-Policy: ${policy}`);
  if (result.split(/\r?\n/).some((line) => line.length > 2000))
    throw new Error('Cloudflare _headers line exceeds 2000 characters');
  await writeFile(join(directory, '_headers'), result);
}

export function cspHeaders(): AstroIntegration {
  return {
    name: 'csp-headers',
    hooks: { 'astro:build:done': ({ dir }) => generateHeaders(fileURLToPath(dir)) },
  };
}
