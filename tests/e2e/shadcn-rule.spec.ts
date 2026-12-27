import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

import { expect, test, type Page } from '@playwright/test';
import { compile } from 'tailwindcss';

import { shadcnClasses as c } from './shadcn-classes';
import { cn } from '../../src/lib/utils';

// A component passes its className through cn(), so the opt-out classes replace its own ring.
const optOut = cn(c.button, 'focus-visible:ring-0 focus-visible:transition-none');

// Runs the global focus rule published in skills/focus-indicator/references/shadcn.md against the
// registry's own class strings. Each focusable control must show exactly one indicator, drawn by the
// element the reader will look at.
const reference = readFileSync('skills/focus-indicator/references/shadcn.md', 'utf8');
const rule = /```css\n(\/\* route B: globals\.css, outside any @layer \*\/[\s\S]*?)```/.exec(
  reference
)![1]!;

const theme = `@import "tailwindcss";
@custom-variant dark (&:is(.dark *));
:root{--background:oklch(1 0 0);--foreground:oklch(0.145 0 0);--ring:oklch(0.47 0.25 266);--input:oklch(.922 0 0);--border:oklch(.922 0 0);--primary:oklch(.205 0 0);--primary-foreground:#fff;--destructive:oklch(.577 .245 27);--accent:oklch(.97 0 0);--popover:#fff;--muted:#eee;--muted-foreground:#555;--radius:.625rem}
@theme inline{--color-background:var(--background);--color-foreground:var(--foreground);--color-ring:var(--ring);--color-input:var(--input);--color-border:var(--border);--color-primary:var(--primary);--color-primary-foreground:var(--primary-foreground);--color-destructive:var(--destructive);--color-accent:var(--accent);--color-popover:var(--popover);--color-muted:var(--muted);--color-muted-foreground:var(--muted-foreground);--radius-lg:var(--radius)}
@layer base{*{@apply border-border outline-ring/50}}`;

const html = `<div style="padding:30px;display:grid;gap:26px;width:340px">
<button id="btn" data-slot="button" class="${c.button}">Save</button>
<div id="ig" data-slot="input-group" role="group" class="${c.inputGroup}"><input id="igi" data-slot="input-group-control" class="${c.inputGroupControl}"><button id="igb" data-slot="button" class="${c.button} h-6 px-2">Go</button></div>
<div id="cmd" data-slot="input-group" role="group" class="${c.inputGroup}"><input id="cmdi" data-slot="command-input" class="${c.commandInput}"></div>
<div id="chips" data-slot="combobox-chips" class="${c.comboboxChips}"><input id="chipi" data-slot="combobox-chip-input" class="${c.comboboxChipInput}"></div>
<div id="thumb" data-slot="slider-thumb" class="${c.sliderThumb}"><input id="thumbi" type="range" style="clip-path:inset(50%);position:absolute;width:1px;height:1px"></div>
<div id="rthumb" data-slot="slider-thumb" role="slider" tabindex="0" class="${c.sliderThumb}"></div>
<div role="menubar" class="flex bg-white"><button id="mbt" data-slot="menubar-trigger" role="menuitem" tabindex="0" class="${c.menubarTrigger}">File</button></div>
<div role="menu" class="bg-white"><div id="item" data-slot="dropdown-menu-item" role="menuitem" tabindex="-1" class="${c.menuItem}">Profile</div></div>
<div role="listbox" class="bg-white"><div id="opt" data-slot="select-item" role="option" tabindex="-1" class="${c.selectItem}">Apple</div></div>
<div id="panel" data-slot="tabs-content" role="tabpanel" tabindex="0" class="${c.tabsContent}">Panel</div>
<div id="dlg" data-slot="dialog-content" role="dialog" tabindex="-1" class="outline-none bg-white p-4">Dialog</div>
<button id="own" data-slot="button" data-focus="custom" class="${optOut}">Custom</button>
<div id="ownig" data-slot="input-group" data-focus="custom" role="group" class="${c.inputGroup}"><input id="owni" data-slot="input-group-control" class="${c.inputGroupControl}"></div>
</div>`;

// What the reader should see: the id of the single element that draws the indicator ([] for none).
const expected: Record<string, string[]> = {
  btn: ['btn'],
  igi: ['ig'],
  igb: ['igb'],
  cmdi: ['cmd'],
  chipi: ['chips'],
  thumbi: ['thumb'],
  rthumb: ['rthumb'],
  mbt: ['mbt'],
  item: ['item'],
  opt: ['opt'],
  panel: ['panel'],
  dlg: [],
  own: [],
};

async function stylesheet(extra: string) {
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
    [...html.matchAll(/class="([^"]*)"/gs)].flatMap((match) => match[1]!.split(/\s+/))
  );
  return compiled.build([...candidates]);
}

// Every element whose ring or visible outline differs between blurred and focused.
const indicators = (id: string) => {
  const target = document.getElementById(id) as HTMLElement;
  // Visually hidden elements (a slider's native input) draw nothing the reader can see.
  const all = [...document.querySelectorAll<HTMLElement>('#w *')].filter(
    (element) => getComputedStyle(element).clipPath === 'none'
  );
  const signature = (element: Element) => {
    const style = getComputedStyle(element);
    // Zero-size shadows (any color) draw nothing, so they do not count as an indicator.
    const shadow = style.boxShadow
      .replace(/^none$/, '')
      .replace(/(?:\w+\([^)]*\)|\w+) 0px 0px 0px 0px( inset)?(, )?/g, '')
      .replace(/, $/, '');
    const outline =
      style.outlineStyle === 'none' || /rgba\([^)]*, 0\)$/.test(style.outlineColor)
        ? ''
        : `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`;
    return `${shadow}|${outline}`;
  };
  (document.activeElement as HTMLElement | null)?.blur();
  const before = all.map(signature);
  target.focus();
  const matches = target.matches(':focus-visible');
  return {
    matches,
    changed: all.filter((element, index) => signature(element) !== before[index]).map((e) => e.id),
  };
};

async function render(page: Page, extra: string) {
  const css = await stylesheet(extra);
  await page.setContent(
    `<!doctype html><html><head><style>body{font:16px sans-serif;margin:20px}${css}</style></head><body><div id="w">${html}</div></body></html>`
  );
  await page.keyboard.press('Shift');
}

test.describe('the published shadcn focus rule', () => {
  test('shows one indicator per control, on the right element', async ({ page }) => {
    await render(page, rule);
    for (const [id, drawn] of Object.entries(expected)) {
      const result = await page.evaluate(indicators, id);
      expect(result, id).toEqual({ matches: true, changed: drawn });
    }
  });

  test('the opted-out input group keeps the global ring off', async ({ page }) => {
    await render(page, rule);
    const shadow = await page.evaluate(() => {
      (document.getElementById('owni') as HTMLElement).focus();
      return getComputedStyle(document.getElementById('ownig')!).boxShadow;
    });
    // The component's own single 50% ring may show; the double ring from the rule must not.
    expect(shadow).not.toContain('5px');
  });

  test('a browser without :has() still gets the main ring', async ({ page }) => {
    // Block 2 is its own rule: dropping it must leave block 1 working.
    const withoutParent = rule.replace(/\/\* 2\.[\s\S]*?(?=\/\* 3\.)/, '');
    await render(page, withoutParent);
    const result = await page.evaluate(indicators, 'btn');
    expect(result).toEqual({ matches: true, changed: ['btn'] });
  });

  test('menu items and triggers differ from their resting outline in forced colors', async ({
    page,
    browserName,
  }) => {
    // eslint-disable-next-line playwright/no-skipped-test
    test.skip(browserName !== 'chromium', 'forced colors are only repainted by Chromium here');
    await page.emulateMedia({ forcedColors: 'active' });
    await render(page, rule);
    for (const id of ['mbt', 'item', 'opt']) {
      const state = await page.evaluate((target) => {
        const element = document.getElementById(target) as HTMLElement;
        const read = () => {
          const style = getComputedStyle(element);
          return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`;
        };
        element.blur();
        const rest = read();
        element.focus();
        return { rest, focused: read() };
      }, id);
      expect(state.focused, id).not.toBe(state.rest);
      expect(state.focused, id).toMatch(/^solid 3px/);
    }
  });
});
