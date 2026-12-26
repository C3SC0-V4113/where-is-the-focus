import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

import { expect, test, type Page } from '@playwright/test';
import { compile } from 'tailwindcss';

import { shadcnClasses as c } from './shadcn-classes';
import { registryClasses as r } from './shadcn-registry-classes';

// Renders the class lists that skills/focus-indicator/references/shadcn.md recommends for Route A
// (edit the components). The CSS and the markup come out of the markdown itself, so the guide and
// this test cannot drift apart. The stock registry classes are rendered next to them to prove they
// fail where the edited ones pass.
const reference = readFileSync('skills/focus-indicator/references/shadcn.md', 'utf8');
const rule = /```css\n(\/\* route A: globals\.css \*\/[\s\S]*?)```/.exec(reference)![1]!;
const cases = Object.fromEntries(
  [...reference.matchAll(/```html\n<!-- focus-case: ([\w-]+) -->\n([\s\S]*?)```/g)].map((match) => [
    match[1]!,
    match[2]!,
  ])
);

interface Expectation {
  name: string;
  focus: string; // the element that receives keyboard focus
  draws: string; // the element that draws the ring
  inset?: boolean;
  inner?: string; // an element that must draw nothing (focus is on a child of `draws`)
}

const expectations: Expectation[] = [
  { name: 'button', focus: 'button', draws: 'button' },
  { name: 'button-outline', focus: 'button-outline', draws: 'button-outline' },
  { name: 'input', focus: 'input', draws: 'input' },
  { name: 'checkbox', focus: 'checkbox', draws: 'checkbox' },
  { name: 'invalid', focus: 'invalid', draws: 'invalid' },
  { name: 'tab', focus: 'tab', draws: 'tab' },
  { name: 'tab-new-york', focus: 'tab-new-york', draws: 'tab-new-york' },
  { name: 'tab-line', focus: 'tab-line', draws: 'tab-line' },
  { name: 'slider', focus: 'slider-input', draws: 'slider' },
  { name: 'slider-radix', focus: 'slider-radix', draws: 'slider-radix' },
  { name: 'menu-item', focus: 'menu-item', draws: 'menu-item', inset: true },
  { name: 'input-group', focus: 'group-input', draws: 'group', inner: 'group-input' },
  {
    name: 'input-group-invalid',
    focus: 'group-invalid-input',
    draws: 'group-invalid',
    inner: 'group-invalid-input',
  },
  { name: 'command', focus: 'command-input', draws: 'command', inner: 'command-input' },
];

// shadcn's own base layer sets `* { outline-ring/50 }`; the guide must not depend on it.
const theme = (star: boolean) => `@import "tailwindcss";
@custom-variant dark (&:is(.dark *));
:root{--background:oklch(1 0 0);--foreground:oklch(0.145 0 0);--ring:oklch(0.47 0.25 266);--input:oklch(.922 0 0);--border:oklch(.922 0 0);--primary:oklch(.205 0 0);--primary-foreground:#fff;--destructive:oklch(.577 .245 27);--accent:oklch(.97 0 0);--accent-foreground:oklch(.205 0 0);--popover:#fff;--muted:#eee;--muted-foreground:#555;--radius:.625rem}
@theme inline{--color-background:var(--background);--color-foreground:var(--foreground);--color-ring:var(--ring);--color-input:var(--input);--color-border:var(--border);--color-primary:var(--primary);--color-primary-foreground:var(--primary-foreground);--color-destructive:var(--destructive);--color-accent:var(--accent);--color-accent-foreground:var(--accent-foreground);--color-popover:var(--popover);--color-muted:var(--muted);--color-muted-foreground:var(--muted-foreground);--radius-lg:var(--radius)}
@layer base{*{@apply border-border ${star ? 'outline-ring/50' : ''}}}`;

const variants = [
  { label: 'with `* { outline-ring/50 }`', star: true },
  { label: 'without `* { outline-ring/50 }`', star: false },
];

async function render(page: Page, markup: string, star: boolean) {
  const require = createRequire(resolve('package.json'));
  const base = dirname(require.resolve('tailwindcss/package.json'));
  const compiled = await compile(theme(star) + '\n' + rule, {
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

const allCases = Object.values(cases).join('\n');

// What the element paints for focus, read in the same task as the focus() call.
const paint = ({ focus, draws, inner }: { focus: string; draws: string; inner?: string }) => {
  const target = document.getElementById(draws)!;
  const read = (element: HTMLElement) => {
    const style = getComputedStyle(element);
    return {
      shadow: style.boxShadow
        .replace(/(?:\w+\([^)]*\)|\w+) 0px 0px 0px 0px(?: inset)?(?:, |$)/g, '')
        .replace(/, $/, ''),
      outline: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`,
      border: style.borderTopColor,
      background: style.backgroundColor,
    };
  };
  (document.activeElement as HTMLElement | null)?.blur();
  const rest = read(target);
  const input = document.getElementById(focus) as HTMLElement;
  input.focus();
  return {
    matches: input.matches(':focus-visible'),
    rest,
    first: read(target),
    inner: inner ? read(document.getElementById(inner)!) : null,
    // Every transition that runs on the element, whatever the property.
    transitions: target.getAnimations().length,
  };
};

type Paint = Awaited<ReturnType<typeof paintResult>>;
const paintResult = (page: Page, args: { focus: string; draws: string; inner?: string }) =>
  page.evaluate(paint, args);

// The same bar for the edited classes (must pass) and the stock ones (must fail).
function ringProblems(state: Paint, inset = false): string[] {
  const problems: string[] = [];
  if (!state.matches) problems.push('not :focus-visible');
  if (state.first.shadow === state.rest.shadow) problems.push('shadow does not change');
  if (!state.first.shadow.includes(inset ? 'inset' : '5px')) problems.push('no double ring');
  if (/\/ [\d.]+\)|rgba\(/.test(state.first.shadow)) problems.push('translucent ring');
  if (state.transitions !== 0) problems.push(`${state.transitions} transition(s) running`);
  return problems;
}

test.describe('Route A: the recommended edited-component classes', () => {
  test('the guide has a snippet for every case', () => {
    expect(Object.keys(cases).sort()).toEqual(
      [...expectations.map((e) => e.name), 'opt-out'].sort()
    );
  });

  for (const { label, star } of variants) {
    test.describe(label, () => {
      for (const { name, focus, draws, inset, inner } of expectations) {
        test(`${name}: an opaque ring, complete on the first frame`, async ({ page }) => {
          await render(page, allCases, star);
          const state = await paintResult(page, { focus, draws, inner });
          // No transition at all runs on the focused element, so the ring is whole on frame one.
          expect(ringProblems(state, inset)).toEqual([]);
          // Focus on a child: the child draws no second ring and no outline of its own.
          expect(state.inner?.shadow ?? '').toBe('');
          expect(state.inner?.outline ?? 'none').toMatch(/^none/);
          // Still the same once any transition would have finished.
          await expect
            .poll(() =>
              page.evaluate((id) => getComputedStyle(document.getElementById(id)!).boxShadow, draws)
            )
            .toContain(inset ? 'inset' : '5px');
        });
      }

      test('invalid: the focus ring replaces the red ring and the border stays red', async ({
        page,
      }) => {
        await render(page, allCases, star);
        const state = await paintResult(page, { focus: 'invalid', draws: 'invalid' });
        expect(state.rest.shadow).not.toBe(''); // a red ring at rest
        expect(state.first.shadow).toContain('5px'); // the focus ring while focused
        expect(state.first.border).toBe(state.rest.border); // the border does not turn to --ring
        const destructive = await page.evaluate(() => {
          const probe = document.createElement('i');
          probe.style.color = 'oklch(.577 .245 27)';
          document.body.append(probe);
          return getComputedStyle(probe).color;
        });
        expect(state.first.border).toBe(destructive);
      });

      test('a button inside the group draws its own ring and leaves the group quiet', async ({
        page,
      }) => {
        await render(page, allCases, star);
        const group = await paintResult(page, { focus: 'group-button', draws: 'group' });
        expect(group.first.shadow).toBe(group.rest.shadow);
        const button = await paintResult(page, { focus: 'group-button', draws: 'group-button' });
        expect(ringProblems(button)).toEqual([]);
      });

      test('opt-out: the pattern replaces the ring and does not fade in', async ({ page }) => {
        await render(page, allCases, star);
        const state = await paintResult(page, { focus: 'opt-out', draws: 'opt-out' });
        expect(state.first.shadow).toBe('');
        expect(state.first.background).not.toBe(state.rest.background);
        expect(state.transitions).toBe(0);
      });

      test('opt-out: a pattern with its own focus shadow wins over the ring', async ({ page }) => {
        const own = cases['opt-out']!.replace('id="opt-out"', 'id="own-shadow"').replace(
          'focus-visible:shadow-none!',
          'focus-visible:shadow-[0_0_0_4px_#c00]!'
        );
        await render(page, own, star);
        const state = await paintResult(page, { focus: 'own-shadow', draws: 'own-shadow' });
        expect(state.first.shadow).toContain('0px 0px 0px 4px');
        expect(state.first.shadow).not.toContain('5px');
        expect(state.transitions).toBe(0);
      });

      // Stock registry classes, each rendered the way the registry ships them.
      const stock: Array<Expectation & { html: string }> = [
        {
          name: 'nova button',
          focus: 's1',
          draws: 's1',
          html: `<button id="s1" class="${c.button}">x</button>`,
        },
        {
          name: 'nova input',
          focus: 's2',
          draws: 's2',
          html: `<input id="s2" class="${r.novaInput}">`,
        },
        {
          name: 'new-york input',
          focus: 's3',
          draws: 's3',
          html: `<input id="s3" class="${r.newYorkInput}">`,
        },
        {
          name: 'new-york outline button',
          focus: 's4',
          draws: 's4',
          html: `<button id="s4" class="${r.newYorkOutlineButton}">x</button>`,
        },
        {
          name: 'new-york checkbox',
          focus: 's5',
          draws: 's5',
          html: `<button id="s5" role="checkbox" aria-checked="false" class="${r.newYorkCheckbox}"></button>`,
        },
        {
          name: 'radix slider thumb',
          focus: 's6',
          draws: 's6',
          html: `<div id="s6" role="slider" tabindex="0" class="${r.newYorkSliderThumb}"></div>`,
        },
        {
          name: 'nova tabs trigger',
          focus: 's7',
          draws: 's7',
          html: `<button id="s7" role="tab" data-active class="${r.novaTabsTrigger}">x</button>`,
        },
        {
          name: 'nova input group',
          focus: 's8i',
          draws: 's8',
          html: `<div id="s8" data-slot="input-group" role="group" class="${c.inputGroup}"><input id="s8i" data-slot="input-group-control" class="${c.inputGroupControl}"></div>`,
        },
        {
          name: 'nova command',
          focus: 's9i',
          draws: 's9',
          html: `<div id="s9" data-slot="input-group" role="group" class="${r.novaInputGroup}"><input id="s9i" data-slot="command-input" class="${r.novaCommandInput}"></div>`,
        },
      ];
      for (const item of stock) {
        test(`stock ${item.name}: fails the same bar`, async ({ page }) => {
          await render(page, item.html, star);
          const state = await paintResult(page, { focus: item.focus, draws: item.draws });
          expect(ringProblems(state).length, JSON.stringify(state)).toBeGreaterThan(0);
        });
      }
    });
  }

  for (const { label, star } of variants) {
    // What a reader gets by following the text before the V1 and V2 fixes: the same snippets
    // with the data-variant shadow or the invalid group ring written without the guard.
    const oldAdvice: Array<{ name: string; html: string; focus: string; draws: string }> = [
      {
        name: 'active tab (nova) with data-active:shadow-sm',
        html: cases['tab']!.replace('not-focus-visible:shadow-sm', 'shadow-sm'),
        focus: 'tab',
        draws: 'tab',
      },
      {
        name: 'active tab (new-york) with data-[state=active]:shadow-sm',
        html: cases['tab-new-york']!.replace('not-focus-visible:shadow-sm', 'shadow-sm'),
        focus: 'tab-new-york',
        draws: 'tab-new-york',
      },
      {
        name: 'line tab with data-active:shadow-none',
        html: cases['tab-line']!.replace('not-focus-visible:shadow-none', 'shadow-none'),
        focus: 'tab-line',
        draws: 'tab-line',
      },
      {
        name: 'invalid input group without not-has',
        html: cases['input-group-invalid']!.replaceAll(
          'not-has-[[data-slot=input-group-control]:focus-visible]:',
          ''
        ),
        focus: 'group-invalid-input',
        draws: 'group-invalid',
      },
    ];
    for (const item of oldAdvice) {
      test(`${label}: following the old text fails (${item.name})`, async ({ page }) => {
        expect(item.html).not.toBe(
          cases[item.draws === 'group-invalid' ? 'input-group-invalid' : item.draws]
        );
        await render(page, item.html, star);
        const state = await paintResult(page, { focus: item.focus, draws: item.draws });
        expect(ringProblems(state).length, JSON.stringify(state)).toBeGreaterThan(0);
      });
    }
  }

  test('an invalid input group shows its red ring at rest and the focus ring when focused', async ({
    page,
  }) => {
    await render(page, allCases, true);
    const state = await paintResult(page, {
      focus: 'group-invalid-input',
      draws: 'group-invalid',
    });
    expect(state.rest.shadow).not.toBe('');
    expect(state.rest.shadow).not.toContain('5px');
    expect(state.first.shadow).toContain('5px');
  });

  test('every case still draws an outline in forced colors', async ({ page, browserName }) => {
    // eslint-disable-next-line playwright/no-skipped-test
    test.skip(browserName !== 'chromium', 'forced colors are only repainted by Chromium here');
    await page.emulateMedia({ forcedColors: 'active' });
    await render(page, allCases, true);
    for (const { name, focus, draws, inner } of expectations) {
      const state = await paintResult(page, { focus, draws, inner });
      expect(state.first.outline, name).not.toBe(state.rest.outline);
      expect(state.first.outline, name).toMatch(/^solid [1-9]/);
      expect(state.first.outline, name).not.toMatch(/rgba\([^)]*, 0\)$/);
      expect(state.inner?.outline ?? 'none', name).toMatch(/^none/);
    }
  });
});
