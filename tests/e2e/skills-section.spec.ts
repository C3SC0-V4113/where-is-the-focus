import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

const locales = [
  {
    route: '/',
    index: 'Contenido',
    tocEntry: 'Llévatelo a tu proyecto',
    eyebrow: '09 · Skills para agentes',
    title: 'Llévatelo a tu proyecto',
    heroLink: 'Instala las skills en tu proyecto',
    tabs: 'Forma de instalación',
    cliTab: 'skills CLI',
    claudeTab: 'Claude Code',
    copy: 'Copiar',
    copied: 'Copiado',
    hint: 'Claude Code recibe los comandos de uno en uno: copia y pega cada uno por separado.',
    links: ['las skills en GitHub', 'la página en skills.sh'],
  },
  {
    route: '/en/',
    index: 'Contents',
    tocEntry: 'Take it to your project',
    eyebrow: '09 · Agent skills',
    title: 'Take it to your project',
    heroLink: 'Install the skills in your project',
    tabs: 'Install method',
    cliTab: 'skills CLI',
    claudeTab: 'Claude Code',
    copy: 'Copy',
    copied: 'Copied',
    hint: 'Claude Code takes commands one at a time: copy and paste each one separately.',
    links: ['the skills on GitHub', 'the page on skills.sh'],
  },
] as const;

const commands = {
  cli: ['npx skills add C3SC0-V4113/where-is-the-focus'],
  claude: ['/plugin marketplace add C3SC0-V4113/where-is-the-focus', '/plugin install focus@focus'],
};

async function openSection(page: Page, route: string) {
  await page.goto(route);
  const section = page.locator('#skills');
  await section.scrollIntoViewIfNeeded();
  // The island is hydrated once Astro drops the ssr marker.
  await expect(section.locator('astro-island[ssr]')).toHaveCount(0);
  return section;
}

// Narrow viewports make a long command a focusable scroll region, so the copy button can be the
// second stop after the tabs. Walk the Tab order until the target has focus and return every stop
// visited on the way (the target included). Throws when the target is never reached.
async function tabTo(page: Page, target: Locator, key: 'Tab' | 'Shift+Tab' = 'Tab') {
  const visited: string[] = [];
  for (let stop = 0; stop < 4; stop++) {
    await page.keyboard.press(key);
    visited.push(
      await page.evaluate(() => {
        const node = document.activeElement;
        return `${node?.getAttribute('role') ?? node?.tagName.toLowerCase()}:${node?.textContent?.trim().slice(0, 20)}`;
      })
    );
    if (await target.evaluate((node) => node === document.activeElement)) return visited;
  }
  throw new Error(`Tab order never reached the target; visited ${visited.join(' > ')}`);
}

/** Contrast of a control's text against its composited background, in the page's current state. */
async function textContrast(item: Locator) {
  return item.evaluate(async (element) => {
    // The caller already confirmed :hover. Let two frames pass so the hover style is applied and
    // its transition has started, force a style recalculation, then wait for it to finish.
    for (let frame = 0; frame < 2; frame++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    element.getBoundingClientRect();
    await Promise.all(element.getAnimations().map((animation) => animation.finished));
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    const rgba = (color: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = '#000';
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
      return { r: r!, g: g!, b: b!, a: a! / 255 };
    };
    // Composite the backgrounds from the page root down to the element.
    const chain: Element[] = [];
    for (let node: Element | null = element; node; node = node.parentElement) chain.unshift(node);
    let base = { r: 255, g: 255, b: 255 };
    for (const node of chain) {
      const bg = rgba(getComputedStyle(node).backgroundColor);
      base = {
        r: bg.r * bg.a + base.r * (1 - bg.a),
        g: bg.g * bg.a + base.g * (1 - bg.a),
        b: bg.b * bg.a + base.b * (1 - bg.a),
      };
    }
    const fg = rgba(getComputedStyle(element).color);
    const text = {
      r: fg.r * fg.a + base.r * (1 - fg.a),
      g: fg.g * fg.a + base.g * (1 - fg.a),
      b: fg.b * fg.a + base.b * (1 - fg.a),
    };
    const luminance = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const [lr, lg, lb] = [r, g, b].map((channel) => {
        const value = channel / 255;
        return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * lr! + 0.7152 * lg! + 0.0722 * lb!;
    };
    const [light, dark] = [luminance(text), luminance(base)].sort((a, b) => b - a);
    return (light! + 0.05) / (dark! + 0.05);
  });
}

async function expectVisibleFocus(item: Locator) {
  const style = await item.evaluate(async (element) => {
    await Promise.all(element.getAnimations().map((animation) => animation.finished));
    const computed = getComputedStyle(element);
    return {
      style: computed.outlineStyle,
      width: parseFloat(computed.outlineWidth),
      color: computed.outlineColor,
    };
  });
  expect(style.style).toBe('solid');
  expect(style.width).toBeGreaterThanOrEqual(2);
  expect(style.color).not.toBe('rgba(0, 0, 0, 0)');
}

for (const locale of locales) {
  test.describe(locale.route, () => {
    test('the index entry and the hero link lead to section 09', async ({ page }) => {
      await page.goto(locale.route);
      const index = page.getByRole('navigation', { name: locale.index });
      const entry = index.getByRole('link', { name: new RegExp(`${locale.tocEntry}$`) });
      await expect(entry).toHaveAttribute('href', '#skills');
      await entry.click();
      await expect(page).toHaveURL(/#skills$/);
      const section = page.locator('#skills');
      await expect(section).toHaveAttribute('aria-labelledby', 'h-skills');
      await expect(section.locator('[data-slot=section-eyebrow]')).toHaveText(locale.eyebrow);
      await expect(section.getByRole('heading', { level: 2 })).toHaveText(locale.title);
      await expect(section).toBeInViewport();

      await page.goto(locale.route);
      const hero = page.locator('[data-slot=hero-meta]').getByRole('link', {
        name: locale.heroLink,
      });
      await expect(hero).toHaveAttribute('href', '#skills');
      await hero.click();
      await expect(page).toHaveURL(/#skills$/);
      await expect(page.locator('#skills')).toBeInViewport();
    });

    test('comes after the questions and before the closing, with real links', async ({ page }) => {
      await page.goto(locale.route);
      const ids = await page
        .locator('main > section')
        .evaluateAll((nodes) => nodes.map((n) => n.id));
      expect(ids.slice(-2)).toEqual(['questions', 'skills']);
      await expect(
        page.locator('main + [data-slot=closing], main ~ [data-slot=closing]')
      ).toHaveCount(1);

      const more = page.locator('#skills [data-slot=section-more]');
      await expect(more.getByRole('link')).toHaveText([...locale.links]);
      expect(
        await more
          .getByRole('link')
          .evaluateAll((links) => links.map((a) => a.getAttribute('href')))
      ).toEqual([
        'https://github.com/C3SC0-V4113/where-is-the-focus/tree/main/skills',
        'https://www.skills.sh/c3sc0-v4113/where-is-the-focus',
      ]);
    });

    test('the tabs are a single Tab stop and arrows move between them', async ({ page }) => {
      const section = await openSection(page, locale.route);
      const tablist = section.getByRole('tablist', { name: locale.tabs });
      const cli = tablist.getByRole('tab', { name: locale.cliTab });
      const claude = tablist.getByRole('tab', { name: locale.claudeTab });
      await expect(cli).toHaveAttribute('aria-selected', 'true');
      await expect(cli).toHaveAttribute('tabindex', '0');
      await expect(claude).toHaveAttribute('tabindex', '-1');

      await cli.focus();
      // Leaves the tablist: no Tab stop lands on the other tab.
      const copyButton = section.getByRole('tabpanel', { name: locale.cliTab }).getByRole('button');
      const visited = await tabTo(page, copyButton);
      expect(visited.filter((stop) => stop.startsWith('tab:'))).toEqual([]);
      await expect(claude).not.toBeFocused();
      await expect(copyButton).toBeFocused();
      await tabTo(page, cli, 'Shift+Tab');
      await expect(cli).toBeFocused();

      await page.keyboard.press('ArrowRight');
      await expect(claude).toBeFocused();
      await expect(claude).toHaveAttribute('aria-selected', 'true');
      const panel = section.getByRole('tabpanel', { name: locale.claudeTab });
      await expect(panel.getByTestId('install-command')).toHaveText(commands.claude);
      await expect(panel).toContainText(locale.hint);
      await page.keyboard.press('ArrowLeft');
      await expect(cli).toBeFocused();
      await expect(section.getByRole('tabpanel', { name: locale.cliTab })).toBeVisible();
      await page.keyboard.press('End');
      await expect(claude).toBeFocused();
      await page.keyboard.press('Home');
      await expect(cli).toBeFocused();
    });

    test('copies a command from the keyboard and focus stays on the button', async ({
      page,
      browserName,
    }) => {
      // eslint-disable-next-line playwright/no-skipped-test
      test.skip(browserName !== 'chromium', 'Clipboard permissions are a Chromium feature');
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
      const section = await openSection(page, locale.route);
      const tab = section.getByRole('tab', { name: locale.cliTab });
      await tab.focus();

      const cliPanel = section.getByRole('tabpanel', { name: locale.cliTab });
      await tabTo(page, cliPanel.getByRole('button'));
      await page.keyboard.press('Enter');
      const copied = section.getByRole('button', { name: locale.copied, exact: true });
      await expect(copied).toBeFocused();
      await expect(section.getByRole('status')).toHaveText(locale.copied);
      await expect
        .poll(() => page.evaluate(() => navigator.clipboard.readText()))
        .toBe(commands.cli[0]);

      await section.getByRole('tab', { name: locale.claudeTab }).focus();
      const claudeButtons = section
        .getByRole('tabpanel', { name: locale.claudeTab })
        .locator('[data-slot=install-command] button');
      await tabTo(page, claudeButtons.nth(0));
      await page.keyboard.press('Space');
      await expect(claudeButtons.nth(0)).toHaveText(locale.copied);
      await expect(claudeButtons.nth(0)).toBeFocused();
      // The other command keeps its own label and name.
      await expect(claudeButtons.nth(1)).toHaveText(locale.copy);
      await expect(claudeButtons.nth(1)).toHaveAttribute('aria-label', /2/);
      await expect
        .poll(() => page.evaluate(() => navigator.clipboard.readText()))
        .toBe(commands.claude[0]);
      await tabTo(page, claudeButtons.nth(1));
      await page.keyboard.press('Enter');
      await expect(claudeButtons.nth(1)).toHaveText(locale.copied);
      await expect
        .poll(() => page.evaluate(() => navigator.clipboard.readText()))
        .toBe(commands.claude[1]);
    });

    test('the copy buttons keep their visible label in the accessible name', async ({ page }) => {
      const section = await openSection(page, locale.route);
      for (const [tab, expected] of [
        [locale.cliTab, commands.cli],
        [locale.claudeTab, commands.claude],
      ] as const) {
        await section.getByRole('tab', { name: tab }).click();
        const panel = section.getByRole('tabpanel', { name: tab });
        const names = await panel.getByRole('button').evaluateAll((buttons) =>
          buttons.map((button) => ({
            visible: button.textContent?.trim() ?? '',
            name: button.getAttribute('aria-label') ?? '',
          }))
        );
        expect(names).toHaveLength(expected.length);
        for (const [index, command] of expected.entries()) {
          await expect(panel.getByRole('button').nth(index)).toHaveAccessibleDescription(command);
        }
        for (const { visible, name } of names) {
          expect(visible).toBe(locale.copy);
          expect(name.toLowerCase()).toContain(visible.toLowerCase());
        }
      }
    });

    test('keeps a visible focus indicator in forced-colors mode', async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      const section = await openSection(page, locale.route);
      const tab = section.getByRole('tab', { name: locale.cliTab });
      await page.keyboard.press('Tab'); // make the page keyboard-driven
      await tab.focus();
      await expect(tab).toBeFocused();
      await expectVisibleFocus(tab);
      const copy = section.getByRole('tabpanel', { name: locale.cliTab }).getByRole('button');
      await tabTo(page, copy);
      await expect(copy).toBeFocused();
      await expectVisibleFocus(copy);
    });

    for (const width of [320, 412]) {
      test(`does not overflow horizontally at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        const section = await openSection(page, locale.route);
        for (const name of [locale.cliTab, locale.claudeTab]) {
          await section.getByRole('tab', { name }).click();
          const overflow = await page.evaluate(() => ({
            page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            block:
              document.querySelector('#skills [data-testid=install-block]')!.scrollWidth -
              document.querySelector('#skills [data-testid=install-block]')!.clientWidth,
          }));
          expect(overflow).toEqual({ page: 0, block: 0 });
          const box = await section.getByTestId('install-block').boundingBox();
          expect(box!.x).toBeGreaterThanOrEqual(0);
          expect(box!.x + box!.width).toBeLessThanOrEqual(width);
        }
      });
    }

    test('has no automatically detectable accessibility violations', async ({ page }) => {
      const section = await openSection(page, locale.route);
      await section.getByRole('tab', { name: locale.claudeTab }).click();
      const results = await new AxeBuilder({ page })
        .include('#skills')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(
        results.violations.map(({ id, nodes }) => ({
          id,
          nodes: nodes.map(({ target, html, any }) => [String(target), html, any[0]?.message]),
        }))
      ).toEqual([]);
    });
  });
}

test('the install tabs do not share state with the CSS/Tailwind preference', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#skills');
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator('astro-island[ssr]')).toHaveCount(0);
  await section.getByRole('tab', { name: 'Claude Code' }).click();
  expect(await page.evaluate(() => localStorage.getItem('foco-lang'))).toBeNull();
  const lab = page.locator('#lab-fv');
  await lab.scrollIntoViewIfNeeded();
  await expect(lab.locator('astro-island[ssr]')).toHaveCount(0);
  await lab.getByRole('tab', { name: 'Tailwind', exact: true }).click();
  await expect(section.getByRole('tab', { name: 'Claude Code' })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await section.getByRole('tab', { name: 'skills CLI' }).click();
  await expect(lab.getByRole('tab', { name: 'Tailwind', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  );
});

for (const locale of locales) {
  test(`${locale.route} hovered tabs keep AA contrast in light theme (install block and code example)`, async ({
    page,
    isMobile,
  }) => {
    // eslint-disable-next-line playwright/no-skipped-test
    test.skip(isMobile, 'Hover needs a pointer');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.addInitScript(() => localStorage.setItem('foco-theme', 'light'));
    await page.goto(locale.route);
    for (const root of ['#skills', '#lab-fv']) {
      const section = page.locator(root);
      await section.scrollIntoViewIfNeeded();
      await expect(section.locator('astro-island[ssr]')).toHaveCount(0);
      const tabs = section.getByRole('tab');
      for (const index of [0, 1]) {
        await tabs.nth(index).hover();
        // hover() can resolve before the style applies: wait until the browser reports :hover.
        await expect
          .poll(() => tabs.nth(index).evaluate((tab) => tab.matches(':hover')))
          .toBe(true);
        expect(await textContrast(tabs.nth(index))).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
}
