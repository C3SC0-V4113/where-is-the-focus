import { expect, test } from '@playwright/test';

const locales = [
  {
    route: '/',
    title: 'El foco también es diseño',
    eyebrow: 'Foco visible · WCAG 2.2 · CSS y Tailwind',
    hint: 'Esta página se recorre con Tab. Pruébalo.',
    meta: '8 argumentos · 6 laboratorios · ejemplos en CSS y Tailwind v4',
    indexName: 'Contenido',
    hrefs: [
      '#premise',
      '#rules',
      '#focus-visible',
      '#ring',
      '#beyond-ring',
      '#obscured',
      '#focus-move',
      '#questions',
      '#skills',
    ],
    entries: [
      'El planteamiento',
      'Qué piden las reglas',
      'Teclado sí, clic no',
      'Diseñar el indicador',
      'Más allá del anillo',
      'Que nada lo tape',
      'A dónde va el foco',
      'Preguntas frecuentes',
      'Llévatelo a tu proyecto',
    ],
  },
  {
    route: '/en/',
    title: 'Focus is design too',
    eyebrow: 'Visible focus · WCAG 2.2 · CSS and Tailwind',
    hint: 'You can move through this page with Tab. Try it.',
    meta: '8 arguments · 6 labs · examples in CSS and Tailwind v4',
    indexName: 'Contents',
    hrefs: [
      '#premise',
      '#rules',
      '#focus-visible',
      '#ring',
      '#beyond-ring',
      '#obscured',
      '#focus-move',
      '#questions',
      '#skills',
    ],
    entries: [
      'The premise',
      'What the rules ask for',
      'Keyboard, not click',
      'Designing the indicator',
      'Beyond the ring',
      'Nothing should cover it',
      'Where focus goes',
      'Frequently asked questions',
      'Take it to your project',
    ],
  },
] as const;

const fullInset = /^inset\(0(?:px|%)?(?:\s+0(?:px|%)?){0,3}\)$/;

for (const locale of locales) {
  for (const theme of ['light', 'dark'] as const) {
    test(`${locale.route} hero ring uses the ${theme} focus token`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.addInitScript((value) => localStorage.setItem('foco-theme', value), theme);
      await page.goto(locale.route);

      const ringedWord = page
        .getByRole('heading', { level: 1, name: locale.title })
        .locator('[data-slot=hero-ringed]');
      await expect(ringedWord).toBeVisible();
      await expect(ringedWord).not.toHaveAttribute('tabindex');
      await expect(ringedWord).not.toBeFocused();

      const ring = await ringedWord.evaluate((element) => {
        const probe = document.body.appendChild(document.createElement('span'));
        probe.style.color = 'var(--ring)';
        const tokenColor = getComputedStyle(probe).color;
        probe.remove();
        const { borderTopStyle, borderTopColor } = getComputedStyle(element, '::after');
        return { borderTopStyle, borderTopColor, tokenColor };
      });
      expect(ring.borderTopStyle).toBe('solid');
      expect(ring.borderTopColor).toBe(ring.tokenColor);
    });
  }

  test(`${locale.route} respects reduced motion and completes the ring drawing`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(locale.route);
    const ringedWord = page
      .getByRole('heading', { level: 1, name: locale.title })
      .locator('[data-slot=hero-ringed]');
    const ringState = () =>
      ringedWord.evaluate(async (element) => {
        const animations = element.getAnimations({ subtree: true });
        await Promise.all(animations.map(({ finished }) => finished));
        const { animationName, clipPath } = getComputedStyle(element, '::after');
        return { animations: animations.length, animationName, clipPath };
      });

    const reduced = await ringState();
    expect(reduced.animations).toBe(0);
    expect(reduced.animationName).toBe('none');
    expect(reduced.clipPath).toMatch(fullInset);

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const drawn = await ringState();
    expect(drawn.animations).toBe(1);
    expect(drawn.animationName).toBe('draw');
    expect(drawn.clipPath).toMatch(fullInset);
  });

  test(`${locale.route} renders the localized hero, index, and landmarks`, async ({ page }) => {
    await page.goto(locale.route);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(locale.title);
    await expect(page.locator('[data-slot=hero-eyebrow]')).toHaveText(locale.eyebrow);
    const metaDescription = await page.locator('meta[name="description"]').getAttribute('content');
    expect(metaDescription).not.toBeNull();
    await expect(page.locator('[data-slot=hero-lede]')).toHaveText(metaDescription ?? '');

    const navigation = page.getByRole('navigation', { name: locale.indexName });
    const list = navigation.getByRole('list');
    await expect(list).toHaveAttribute('role', 'list');
    await expect(list.getByRole('listitem')).toHaveCount(9);
    await expect(navigation.getByRole('link')).toHaveCount(9);
    expect(
      await navigation
        .getByRole('link')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href')))
    ).toEqual([...locale.hrefs]);
    await expect(list.locator('[data-slot=toc-label]')).toHaveText([...locale.entries]);
    await expect(list.locator('[data-slot=toc-number]')).toHaveText(
      locale.entries.map((_, index) => `0${index + 1}`)
    );
    const tocLayout = await navigation.getByRole('link').evaluateAll((links) =>
      links.map((link) => {
        const item = link.closest('li')!;
        const number = link.querySelector('[data-slot=toc-number]')!;
        const label = link.querySelector('[data-slot=toc-label]')!;
        const linkBounds = link.getBoundingClientRect();
        const itemBounds = item.getBoundingClientRect();
        const numberBounds = number.getBoundingClientRect();
        const labelBounds = label.getBoundingClientRect();
        return {
          linkWidth: linkBounds.width,
          itemWidth: itemBounds.width,
          labelLeft: labelBounds.left,
          numberRight: numberBounds.right,
          labelWidth: labelBounds.width,
          numberWidth: numberBounds.width,
        };
      })
    );
    expect(tocLayout).toHaveLength(9);
    expect(
      tocLayout.every(({ linkWidth, itemWidth }) => Math.abs(linkWidth - itemWidth) <= 1)
    ).toBe(true);
    expect(tocLayout.every(({ labelLeft, numberRight }) => labelLeft >= numberRight)).toBe(true);
    expect(tocLayout.every(({ labelWidth, numberWidth }) => labelWidth > numberWidth)).toBe(true);

    // Hero and index sit between the only banner and main, outside it.
    await expect(page.locator('header')).toHaveCount(1);
    await expect(
      page.locator('body > header + [data-slot=hero] + nav[data-slot=toc] + main#content')
    ).toHaveCount(1);
  });

  test(`${locale.route} exposes the keyboard hint and meta line`, async ({ page }) => {
    await page.goto(locale.route);

    const hint = page.locator('[data-slot=hero-tab-hint]');
    await expect(hint).toBeVisible();
    await expect(hint).toHaveText(locale.hint);
    await expect(hint.locator('kbd')).toHaveCount(1);
    await expect(hint.locator('kbd')).toHaveText('Tab');

    const dot = hint.locator('[aria-hidden="true"]');
    await expect(dot).toHaveCount(1);
    // Decorative pulse; heading-motion.spec.ts covers it being off under reduced motion.
    await expect(dot).toHaveCSS('animation-name', 'hint-pulse');
    await expect(page.locator('[data-slot=hero-meta-line]')).toHaveText(locale.meta);

    const accessibleHint = await hint.ariaSnapshot();
    expect(accessibleHint).toBe(`- text: ${locale.hint}`);
  });

  for (const width of [320, 375]) {
    test(`${locale.route} keyboard hint flows inline at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(locale.route);

      const hint = page.locator('[data-slot=hero-tab-hint]');
      const layout = await hint.evaluate((element) => {
        const inlineText = element.children[1] as HTMLSpanElement | undefined;
        const key = element.querySelector('kbd');
        const afterKey = key?.nextSibling;
        const punctuationRange = document.createRange();
        if (key && afterKey?.nodeType === Node.TEXT_NODE) {
          punctuationRange.setStart(afterKey, 0);
          punctuationRange.setEnd(afterKey, 1);
        }
        const punctuation = punctuationRange.getBoundingClientRect();
        const keyBounds = key?.getBoundingClientRect();

        return {
          directChildNodes: [...element.childNodes].map(({ nodeName }) => nodeName),
          directElementCount: element.childElementCount,
          inlineTextTag: inlineText?.tagName ?? null,
          pointAriaHidden: element.children[0]?.getAttribute('aria-hidden'),
          punctuationGap: keyBounds ? punctuation.left - keyBounds.right : null,
          punctuationSharesKeyLine: Boolean(
            keyBounds && punctuation.top < keyBounds.bottom && punctuation.bottom > keyBounds.top
          ),
          horizontalOverflow:
            document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });

      expect(layout.directChildNodes).toEqual(['SPAN', 'SPAN']);
      expect(layout.directElementCount).toBe(2);
      expect(layout.inlineTextTag).toBe('SPAN');
      expect(layout.pointAriaHidden).toBe('true');
      expect(layout.punctuationGap).not.toBeNull();
      expect(layout.punctuationGap).toBeLessThanOrEqual(1);
      expect(layout.punctuationSharesKeyLine).toBe(true);
      expect(layout.horizontalOverflow).toBeLessThanOrEqual(0);
    });
  }

  test(`${locale.route} keyboard hint wraps as inline text at 320px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(locale.route);

    const wrapping = await page.locator('[data-slot=hero-tab-hint]').evaluate((element) => {
      const inlineText = element.children[1] as HTMLSpanElement | undefined;
      const key = element.querySelector('kbd');
      const keyBounds = key?.getBoundingClientRect();
      const textRects: DOMRect[] = [];
      const textWalker = document.createTreeWalker(inlineText ?? element, NodeFilter.SHOW_TEXT);
      let textNode: Node | null;
      while ((textNode = textWalker.nextNode())) {
        if (!textNode.textContent || textNode.parentElement?.closest('kbd')) continue;
        const textRange = document.createRange();
        textRange.selectNodeContents(textNode);
        textRects.push(...textRange.getClientRects());
      }
      const lineTops = new Set(textRects.map(({ top }) => Math.round(top)));

      return {
        inlineTextTag: inlineText?.tagName ?? null,
        inlineTextWidth: inlineText?.getBoundingClientRect().width ?? 0,
        hintWidth: element.getBoundingClientRect().width,
        textLineCount: lineTops.size,
        keySharesTextLine: Boolean(
          keyBounds &&
          textRects.some(({ top, bottom }) => top < keyBounds.bottom && bottom > keyBounds.top)
        ),
        horizontalOverflow:
          document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });

    expect(wrapping.inlineTextTag).toBe('SPAN');
    expect(wrapping.inlineTextWidth).toBeGreaterThanOrEqual(wrapping.hintWidth - 24);
    expect(wrapping.textLineCount).toBeGreaterThanOrEqual(2);
    expect(wrapping.keySharesTextLine).toBe(true);
    expect(wrapping.horizontalOverflow).toBeLessThanOrEqual(0);
  });

  test(`${locale.route} uses the approved Tailwind type scale`, async ({ page }) => {
    await page.goto(locale.route);
    const type = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((element) => {
          const { fontSize, lineHeight, letterSpacing } = getComputedStyle(element);
          return `${fontSize}/${lineHeight} ${letterSpacing}`;
        });

    expect(await type('[data-slot=hero-eyebrow]')).toBe('12px/16px 0.6px');
    expect(await type('[data-slot=toc] li')).toBe('16px/22px normal');
    expect(await type('[data-slot=toc-number]')).toBe('12px/20px normal');
  });

  for (const [width, minColumns, maxColumns] of [
    [320, 1, 1],
    [375, 1, 1],
    [1280, 2, 4],
  ]) {
    test(`${locale.route} fits its content at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(locale.route);

      const layout = await page.evaluate(() => {
        const heading = document.querySelector('h1')!;
        const bounds = heading.getBoundingClientRect();
        const words = document.createRange();
        words.selectNodeContents(heading);
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          wordsInside: [...words.getClientRects()].every(
            ({ left, right, width }) =>
              width === 0 || (left >= bounds.left - 1 && right <= bounds.right + 1)
          ),
          columns: getComputedStyle(
            document.querySelector('[data-slot=toc-list]')!
          ).gridTemplateColumns.split(' ').length,
        };
      });

      expect(layout.overflow).toBeLessThanOrEqual(0);
      expect(layout.wordsInside).toBe(true);
      expect(layout.columns).toBeGreaterThanOrEqual(minColumns);
      expect(layout.columns).toBeLessThanOrEqual(maxColumns);
    });
  }
}
