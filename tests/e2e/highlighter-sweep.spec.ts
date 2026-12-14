import { expect, test } from '@playwright/test';

for (const locale of [
  { path: '/', accept: 'Aceptar', width: 'Grosor', heading: 'El foco también es diseño' },
  { path: '/en/', accept: 'Accept', width: 'Width', heading: 'Focus is design too' },
]) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${locale.path} highlighter sweeps text and fill together in ${colorScheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'no-preference' });
      await page.goto(locale.path);
      const link = page.locator('[data-slot="pattern-highlight"] a').first();
      await link.scrollIntoViewIfNeeded();
      const frames = await link.evaluate(async (element) => {
        const context = document.createElement('canvas').getContext('2d', {
          willReadFrequently: true,
        })!;
        const channels = (value: string) => {
          context.clearRect(0, 0, 1, 1);
          context.fillStyle = '#000';
          context.fillStyle = value;
          context.fillRect(0, 0, 1, 1);
          return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
        };
        const luminance = (rgb: number[]) => {
          const [r, g, b] = rgb.map((channel) => {
            const unit = channel / 255;
            return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const contrast = (a: number[], b: number[]) => {
          const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
          return (hi! + 0.05) / (lo! + 0.05);
        };
        const colorsOf = (image: string) =>
          image
            .split('linear-gradient(')
            .slice(1)
            .map((layer) => {
              let depth = 0;
              let end = layer.length;
              for (let index = 0; index < layer.length; index += 1) {
                const char = layer[index];
                if (char === '(') depth += 1;
                if (char === ')') depth -= 1;
                if (depth === 0 && (char === ',' || char === ')')) {
                  end = index;
                  break;
                }
              }
              return channels(layer.slice(0, end));
            });
        // Engines may serialize repeated layer values once, and CSS cycles the list over the layers.
        const sizes = (value: string) => {
          const list = value.split(/,\s*/).map((size) => size.split(' ')[0]!);
          return [0, 1, 2].map((layer) => list[layer % list.length]!);
        };
        const page = channels(getComputedStyle(document.body).backgroundColor);
        (element as HTMLElement).focus();
        const style = getComputedStyle(element);
        const transitions = element
          .getAnimations()
          .filter((animation) => animation instanceof CSSTransition);
        const duration = Number(transitions[0]?.effect?.getComputedTiming().duration ?? 0);
        for (const animation of transitions) animation.pause();
        const samples = [];
        for (const fraction of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
          for (const animation of transitions) animation.currentTime = duration * fraction;
          const [top, base, fill] = colorsOf(style.backgroundImage);
          const [topSize, baseSize, fillSize] = sizes(style.backgroundSize);
          const covered = parseFloat(fillSize ?? '0') / 100;
          const textColor = channels(style.color);
          const transparent = style.color === 'rgba(0, 0, 0, 0)';
          const uncovered = transparent ? base! : textColor;
          const onCovered = transparent ? top! : textColor;
          samples.push({
            fraction,
            transparent,
            inSync: topSize === fillSize,
            baseFull: baseSize === '100%',
            covered,
            uncovered: covered < 1 ? contrast(uncovered, page) : 21,
            onCovered: covered > 0 ? contrast(onCovered, fill!) : 21,
          });
        }
        return { duration, count: transitions.length, samples };
      });
      expect(frames.count).toBeGreaterThan(0);
      expect(frames.duration).toBeGreaterThan(0);
      expect(frames.samples.some((sample) => sample.covered > 0.1 && sample.covered < 0.9)).toBe(
        true
      );
      for (const sample of frames.samples) {
        expect(sample.transparent).toBe(true);
        expect(sample.inSync).toBe(true);
        expect(sample.baseFull).toBe(true);
        expect(sample.uncovered).toBeGreaterThanOrEqual(4.5);
        expect(sample.onCovered).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  test(`${locale.path} highlighter is instant with reduced motion and visible in forced colors`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(locale.path);
    const link = page.locator('[data-slot="pattern-highlight"] a').first();
    await link.scrollIntoViewIfNeeded();
    await link.focus();
    expect(await link.evaluate((element) => element.getAnimations().length)).toBe(0);
    await expect(link).toHaveCSS('transition-duration', '0s');
    await expect(link).toHaveCSS('background-size', /^100% 100%(, 100% 100%){0,2}$/);
    await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'active' });
    await link.evaluate((element) => (element as HTMLElement).blur());
    await expect(link).not.toHaveCSS('color', 'rgba(0, 0, 0, 0)');
    await expect(link).toHaveCSS('background-image', 'none');
  });

  test(`${locale.path} highlighter keeps text visible when background-clip: text is unsupported`, async ({
    page,
  }) => {
    await page.goto(locale.path);
    const link = page.locator('[data-slot="pattern-highlight"] a').first();
    const supported = await page.evaluate(() => CSS.supports('background-clip', 'text'));
    const rule = await link.evaluate((element) => ({
      transparent: getComputedStyle(element).color === 'rgba(0, 0, 0, 0)',
    }));
    // The transparent color only applies inside @supports, so it can never hide text without the clip.
    expect(rule.transparent).toBe(supported);
    const guarded = await page.evaluate(() => {
      const walk = (rules: CSSRuleList): boolean =>
        Array.from(rules).some(
          (rule) =>
            (rule instanceof CSSSupportsRule &&
              rule.conditionText.includes('background-clip') &&
              rule.cssText.includes('pattern-highlight') &&
              rule.cssText.includes('color')) ||
            ('cssRules' in rule && walk(rule.cssRules as CSSRuleList))
        );
      return Array.from(document.styleSheets).some((sheet) => walk(sheet.cssRules));
    });
    expect(guarded).toBe(true);
  });
}
