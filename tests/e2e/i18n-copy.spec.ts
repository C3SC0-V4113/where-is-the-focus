import { expect, test, type Page } from '@playwright/test';

import {
  ENGLISH_WORDS,
  SPANISH_CHARACTERS,
  SPANISH_WORDS,
  offenders,
  stripEnglishQuotes,
} from '../support/language-detectors';

const pages = [
  {
    route: '/',
    locale: 'es',
    other: 'en',
    mdn: 'https://developer.mozilla.org/es/docs/Web/CSS/:focus-visible',
  },
  {
    route: '/en/',
    locale: 'en',
    other: 'es',
    mdn: 'https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible',
  },
] as const;

interface Corpus {
  texts: string[];
  attributes: string[];
}

/**
 * Collects every text node and every user-facing attribute of the page. It skips
 * script and style, plus any subtree declared in another language with `lang`
 * (the language selector names each language in its own language, on purpose).
 * Code blocks are skipped only when `includeCode` is false.
 */
async function collectCorpus(page: Page, includeCode: boolean): Promise<Corpus> {
  return page.evaluate((withCode) => {
    const pageLanguage = document.documentElement.lang;
    const skipped = withCode
      ? 'script,style,noscript,template'
      : 'script,style,noscript,template,pre,code';
    const texts: string[] = [];
    const attributes: string[] = [];
    const inForeignLanguage = (element: Element) => {
      const scope = element.closest('[lang]');
      return scope !== null && scope.getAttribute('lang') !== pageLanguage;
    };

    for (const element of document.body.querySelectorAll('*')) {
      if (element.closest(skipped) || inForeignLanguage(element)) {
        continue;
      }
      for (const name of ['aria-label', 'title', 'alt', 'placeholder']) {
        const value = element.getAttribute(name);
        if (value) {
          attributes.push(value);
        }
      }
    }

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      const text = node.textContent?.trim();
      if (parent && text && !parent.closest(skipped) && !inForeignLanguage(parent)) {
        texts.push(text);
      }
    }

    attributes.push(document.title);
    for (const selector of [
      'meta[name="description"]',
      'meta[property="og:title"]',
      'meta[property="og:description"]',
      'meta[property="og:image:alt"]',
    ]) {
      const content = document.head.querySelector(selector)?.getAttribute('content');
      if (content) {
        attributes.push(content);
      }
    }
    return { texts, attributes };
  }, includeCode);
}

/**
 * Accessible names of the controls, headings and landmarks in an ARIA snapshot.
 * The role word before the name ("button", "heading") is English YAML syntax, not copy.
 */
function accessibleNames(snapshot: string, excluded: string) {
  return snapshot
    .split('\n')
    .filter((line) =>
      /^\s*- (heading|button|checkbox|switch|radio|tab|link|group|region|navigation|dialog|progressbar)\b/.test(
        line
      )
    )
    .map((line) => /"((?:[^"\\]|\\.)*)"/.exec(line)?.[1] ?? '')
    .filter((name) => name !== '' && name !== excluded);
}

// The pure detection logic and every message string are covered by
// tests/unit/language-copy.test.ts; this spec covers the rendered DOM, attributes and SEO.
// English code blocks are scanned too: the word list has entries that could be legitimate
// inside code (for example `sin` or `solo`), so a hit must be read before adding an exception.
test.describe('English page', () => {
  test('has no Spanish in visible text, code or attributes', async ({ page }) => {
    await page.goto('/en/');
    const { texts, attributes } = await collectCorpus(page, true);
    expect(texts.length).toBeGreaterThan(100);
    expect(offenders(texts, [SPANISH_CHARACTERS, SPANISH_WORDS])).toEqual([]);
    expect(offenders(attributes, [SPANISH_CHARACTERS, SPANISH_WORDS])).toEqual([]);
  });

  test('has no Spanish in the accessible names of controls and headings', async ({ page }) => {
    await page.goto('/en/');
    const snapshot = await page.locator('body').ariaSnapshot();
    // The language selector names Spanish in Spanish, as lang="es" declares.
    const lines = accessibleNames(snapshot, 'ES (Español)');
    expect(lines.length).toBeGreaterThan(40);
    expect(offenders(lines, [SPANISH_CHARACTERS, SPANISH_WORDS])).toEqual([]);
  });
});

test.describe('Spanish page', () => {
  test('has no English prose in visible text or attributes', async ({ page }) => {
    await page.goto('/');
    const { texts, attributes } = await collectCorpus(page, false);
    expect(texts.length).toBeGreaterThan(100);
    expect(offenders(texts.map(stripEnglishQuotes), [ENGLISH_WORDS])).toEqual([]);
    expect(offenders(attributes.map(stripEnglishQuotes), [ENGLISH_WORDS])).toEqual([]);
  });

  test('has no English in the accessible names of controls and headings', async ({ page }) => {
    await page.goto('/');
    const snapshot = await page.locator('body').ariaSnapshot();
    // The language selector names English in English, as lang="en" declares.
    const lines = accessibleNames(snapshot, 'EN (English)').map(stripEnglishQuotes);
    expect(lines.length).toBeGreaterThan(40);
    expect(offenders(lines, [ENGLISH_WORDS])).toEqual([]);
  });
});

for (const { route, locale, other, mdn } of pages) {
  test(`declares ${locale} language, alternates and a same-language MDN link on ${route}`, async ({
    page,
  }) => {
    await page.goto(route);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('link[rel="alternate"][hreflang="es"]')).toHaveAttribute(
      'href',
      'https://a.example/'
    );
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
      'href',
      'https://a.example/en/'
    );
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
      'href',
      'https://a.example/'
    );
    await expect(page.locator(`a[hreflang="${other}"][lang="${other}"]`)).toHaveCount(1);
    await expect(
      page.locator('[data-slot="footer-references"] a[href*="developer.mozilla.org"]')
    ).toHaveAttribute('href', mdn);
  });
}

test.describe('Wrangler 404', () => {
  test.use({ ignoreHTTPSErrors: true });
  for (const entry of [
    {
      route: 'https://127.0.0.1:8787/x',
      locale: 'es',
      includeCode: false,
      excluded: 'EN (English)',
      patterns: [ENGLISH_WORDS],
      clean: stripEnglishQuotes,
    },
    {
      route: 'https://127.0.0.1:8787/en/x',
      locale: 'en',
      includeCode: true,
      excluded: 'ES (Español)',
      patterns: [SPANISH_CHARACTERS, SPANISH_WORDS],
      clean: (text: string) => text,
    },
  ] as const) {
    test(`${entry.locale} 404 has only same-language copy and accessible names`, async ({
      page,
    }) => {
      await page.goto(entry.route);
      await expect(page.locator('html')).toHaveAttribute('lang', entry.locale);
      const { texts, attributes } = await collectCorpus(page, entry.includeCode);
      const snapshot = await page.locator('body').ariaSnapshot();
      const names = accessibleNames(snapshot, entry.excluded);
      expect(texts.length).toBeGreaterThan(0);
      expect(names.length).toBeGreaterThan(0);
      expect(offenders(texts.map(entry.clean), entry.patterns)).toEqual([]);
      expect(offenders(attributes.map(entry.clean), entry.patterns)).toEqual([]);
      expect(offenders(names.map(entry.clean), entry.patterns)).toEqual([]);
    });
  }
});
