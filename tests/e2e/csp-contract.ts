import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { expect, type APIResponse, type Page, type Response } from '@playwright/test';

const expectedSources: Record<string, string[]> = {
  'default-src': ["'self'"],
  'script-src': ["'self'"],
  'script-src-attr': ["'none'"],
  'style-src': ["'self'"],
  'style-src-attr': ["'unsafe-hashes'"],
  'font-src': ["'self'"],
  'img-src': ["'self'", 'data:'],
  'connect-src': ["'self'"],
  'object-src': ["'none'"],
  'base-uri': ["'none'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'none'"],
  'upgrade-insecure-requests': [],
};

export async function expectCsp(response: APIResponse | Response, page: Page) {
  const headers = await response.headersArray();
  const policies = headers.filter(
    (header) => header.name.toLowerCase() === 'content-security-policy'
  );
  expect(policies).toHaveLength(1);
  const directives = policies[0]!.value.split(';').map((part) => part.trim().split(/\s+/));
  expect(directives).toHaveLength(Object.keys(expectedSources).length);
  const hashes: Record<string, Set<string>> = {
    'script-src': new Set(),
    'style-src': new Set(),
    'style-src-attr': new Set(),
  };
  const digest = (value: string) =>
    `'sha256-${createHash('sha256').update(value).digest('base64')}'`;
  for (const file of [
    'dist/index.html',
    'dist/en/index.html',
    'dist/404.html',
    'dist/en/404.html',
  ]) {
    const html = readFileSync(file, 'utf8');
    const values = await page.evaluate((source) => {
      const document = new DOMParser().parseFromString(source, 'text/html');
      return {
        'script-src': Array.from(
          document.querySelectorAll('script:not([src])'),
          (element) => element.textContent ?? ''
        ),
        'style-src': Array.from(
          document.querySelectorAll('style'),
          (element) => element.textContent ?? ''
        ),
        'style-src-attr': Array.from(
          document.querySelectorAll('[style]'),
          (element) => element.getAttribute('style') ?? ''
        ),
      };
    }, html);
    for (const [name, contents] of Object.entries(values)) {
      for (const content of contents) hashes[name]!.add(digest(content));
    }
  }
  const seen = new Set<string>();
  for (const [name, ...sources] of directives) {
    expect(name).toBeDefined();
    expect(seen.has(name!)).toBe(false);
    seen.add(name!);
    expect(expectedSources).toHaveProperty(name!);
    const actualHashes = sources.filter((source) => source.startsWith("'sha256-"));
    expect(actualHashes.sort()).toEqual([...(hashes[name!] ?? [])].sort());
    expect(sources.filter((source) => !source.startsWith("'sha256-")).sort()).toEqual(
      [...expectedSources[name!]!].sort()
    );
  }
  expect([...seen].sort()).toEqual(Object.keys(expectedSources).sort());
}
