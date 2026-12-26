import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

import { expect, test, type Page } from '@playwright/test';
import { compile } from 'tailwindcss';

import { shadcnClasses as c } from './shadcn-classes';

// Renders the class lists that skills/focus-indicator/references/shadcn.md recommends when you edit
// the components (route 2). The markup and the CSS come out of the markdown itself, so the guide and
// this test cannot drift apart.
const reference = readFileSync('skills/focus-indicator/references/shadcn.md', 'utf8');
const rule = /```css\n(\/\* route A: globals\.css \*\/[\s\S]*?)```/.exec(reference)![1]!;
const cases = Object.fromEntries(
  [...reference.matchAll(/```html\n<!-- focus-case: ([\w-]+) -->\n([\s\S]*?)```/g)].map((match) => [
    match[1]!,
    match[2]!,
  ])
);

// The element the reader should see ringed when `focus` receives keyboard focus.
const expectations = [
  { name: 'button', focus: 'button', draws: 'button', inset: false },
  { name: 'invalid', focus: 'invalid', draws: 'invalid', inset: false },
  { name: 'tab', focus: 'tab', draws: 'tab', inset: false },
  { name: 'slider', focus: 'slider-input', draws: 'slider', inset: false },
  { name: 'menu-item', focus: 'menu-item', draws: 'menu-item', inset: true },
] as const;

const theme = `@import "tailwindcss";
@custom-variant dark (&:is(.dark *));
:root{--background:oklch(1 0 0);--foreground:oklch(0.145 0 0);--ring:oklch(0.47 0.25 266);--input:oklch(.922 0 0);--border:oklch(.922 0 0);--primary:oklch(.205 0 0);--primary-foreground:#fff;--destructive:oklch(.577 .245 27);--accent:oklch(.97 0 0);--accent-foreground:oklch(.205 0 0);--popover:#fff;--muted:#eee;--muted-foreground:#555;--radius:.625rem}
@theme inline{--color-background:var(--background);--color-foreground:var(--foreground);--color-ring:var(--ring);--color-input:var(--input);--color-border:var(--border);--color-primary:var(--primary);--color-primary-foreground:var(--primary-foreground);--color-destructive:var(--destructive);--color-accent:var(--accent);--color-accent-foreground:var(--accent-foreground);--color-popover:var(--popover);--color-muted:var(--muted);--color-muted-foreground:var(--muted-foreground);--radius-lg:var(--radius)}
@layer base{*{@apply border-border outline-ring/50}}`;

async function render(page: Page, markup: string, extra = rule) {
  const require = createRequire(resolve('package.json'));
  const base = dirname(require.resolve('tailwindcss/package.json'));
  const compiled = await compile(theme + '\n' + extra, {
    base,
    loadStylesheet: async (id, from) => {
      const path = id === 'tailwindcss' ? resolve(base, 'index.css') : resolve(from, id);
      return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
    },
  });
  const candidates = new Set(
    [...markup.matchAll(/class="([^"]*)"/gs)].flatMap((match) => match[1]!.split(/\s+/))
  );
  const css = compiled.build([...candidates]);
  await page.setContent(
    `<!doctype html><html><head><style>body{font:16px sans-serif;margin:20px}${css}</style></head><body><div style="display:grid;gap:26px;width:340px;padding:30px">${markup}</div></body></html>`
  );
  await page.keyboard.press('Shift'); // keyboard modality, so focus() matches :focus-visible
}

const page_markup = Object.values(cases).join('\n');

// Snapshot of what the element paints for focus, read in the same task as the focus() call.
const paint = ({ focus, draws }: { focus: string; draws: string }) => {
  const target = document.getElementById(draws)!;
  const read = () => {
    const style = getComputedStyle(target);
    return {
      shadow: style.boxShadow,
      outline: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`,
      offset: style.outlineOffset,
    };
  };
  (document.activeElement as HTMLElement | null)?.blur();
  const rest = read();
  const input = document.getElementById(focus) as HTMLElement;
  input.focus();
  return {
    matches: input.matches(':focus-visible'),
    rest,
    first: read(),
    transitions: target
      .getAnimations()
      .map((animation) => (animation as CSSTransition).transitionProperty)
      .filter((property) =>
        ['box-shadow', 'outline-width', 'outline-offset', 'outline-style'].includes(property)
      ),
  };
};

test.describe('the recommended edited-component classes', () => {
  test('the guide has a snippet for every case', () => {
    expect(Object.keys(cases).sort()).toEqual(expectations.map((e) => e.name).sort());
  });

  for (const { name, focus, draws, inset } of expectations) {
    test(`${name}: an opaque ring, complete on the first frame`, async ({ page }) => {
      await render(page, page_markup);
      const state = await page.evaluate(paint, { focus, draws });
      expect(state.matches).toBe(true);
      // Visible: the focused element paints something new.
      expect(state.first.shadow).not.toBe(state.rest.shadow);
      expect(state.first.shadow).toContain(inset ? 'inset' : '5px');
      // Opaque: a translucent ring (ring-ring/50) serializes with an alpha.
      // Tailwind's composed box-shadow carries zero-size transparent placeholders; they draw nothing.
      const drawn = state.first.shadow.replace(/rgba\(0, 0, 0, 0\) 0px 0px 0px 0px(, )?/g, '');
      expect(drawn).not.toMatch(/\/ [\d.]+\)|rgba\(/);
      // Complete at once: no transition of the ring properties starts when focus arrives.
      expect(state.transitions).toEqual([]);
      // Still the same once any transition would have finished.
      await expect
        .poll(() =>
          page.evaluate((id) => getComputedStyle(document.getElementById(id)!).boxShadow, draws)
        )
        .toBe(state.first.shadow);
    });
  }

  test('invalid: the focus ring replaces the red ring and the red border stays', async ({
    page,
  }) => {
    await render(page, page_markup);
    const state = await page.evaluate(() => {
      const input = document.getElementById('invalid') as HTMLElement;
      input.blur();
      const rest = getComputedStyle(input).boxShadow;
      input.focus();
      return { rest, focused: getComputedStyle(input).boxShadow };
    });
    expect(state.rest).not.toBe('none'); // red ring at rest
    expect(state.focused).toContain('5px'); // focus ring on top
    expect(state.focused).not.toBe(state.rest);
  });

  test('without the edits, the stock shadcn classes lose the opaque double ring', async ({
    page,
  }) => {
    await render(page, `<button id="button" class="${c.button}">Save</button>`);
    const shadow = await page.evaluate(() => {
      const el = document.getElementById('button') as HTMLElement;
      el.focus();
      return getComputedStyle(el).boxShadow;
    });
    // ring-3 ring-ring/50 beats the layered rule: single translucent ring, no 5px double ring.
    expect(shadow).not.toContain('5px');
  });

  test('every case still draws an outline in forced colors', async ({ page, browserName }) => {
    // eslint-disable-next-line playwright/no-skipped-test
    test.skip(browserName !== 'chromium', 'forced colors are only repainted by Chromium here');
    await page.emulateMedia({ forcedColors: 'active' });
    await render(page, page_markup);
    for (const { name, focus, draws } of expectations) {
      const state = await page.evaluate(paint, { focus, draws });
      expect(state.first.outline, name).not.toBe(state.rest.outline);
      expect(state.first.outline, name).toMatch(/^solid [1-9]/);
      expect(state.first.outline, name).not.toMatch(/rgba\([^)]*, 0\)$/);
    }
  });
});
