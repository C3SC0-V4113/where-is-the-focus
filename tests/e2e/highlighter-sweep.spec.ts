import { expect, test } from '@playwright/test';

for (const locale of [
  { path: '/', accept: 'Aceptar', width: 'Grosor', heading: 'El foco también es diseño' },
  { path: '/en/', accept: 'Accept', width: 'Width', heading: 'Focus is design too' },
]) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${locale.path} highlighter appears at once and sweeps text and fill out together in ${colorScheme}`, async ({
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
        // Focus is complete on the first frame: nothing transitions on the way in.
        const entering = element
          .getAnimations()
          .filter((animation) => animation instanceof CSSTransition).length;
        // Only leaving sweeps; the text and the fill must stay in lockstep on the way out.
        (element as HTMLElement).blur();
        void style.backgroundSize;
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
        return { duration, count: transitions.length, entering, samples };
      });
      expect(frames.entering).toBe(0);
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

  test(`${locale.path} highlighter layers and transparent text live only inside @supports`, async ({
    page,
  }) => {
    await page.goto(locale.path);
    const outside = await page.evaluate(() => {
      const found: string[] = [];
      const walk = (rules: CSSRuleList, inSupports: boolean) => {
        for (const rule of Array.from(rules)) {
          if (rule instanceof CSSStyleRule && rule.selectorText.includes('pattern-highlight')) {
            const { style } = rule;
            const layered =
              rule.cssText.includes('gradient') || style.backgroundClip.includes('text');
            const hidden = style.color === 'transparent' || style.color === 'rgba(0, 0, 0, 0)';
            if (!inSupports && (layered || hidden)) found.push(rule.cssText);
          }
          if ('cssRules' in rule) {
            const nested =
              inSupports ||
              (rule instanceof CSSSupportsRule && /background:.*\btext\b/.test(rule.conditionText));
            walk(rule.cssRules as CSSRuleList, nested);
          }
        }
      };
      for (const sheet of Array.from(document.styleSheets)) walk(sheet.cssRules, false);
      return found;
    });
    expect(outside).toEqual([]);
  });

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${locale.path} highlighter fallback stays legible without background-clip: text in ${colorScheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'no-preference' });
      // Force the unsupported path: make every background-clip @supports condition false.
      await page.route('**/*.css', async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replace(
          /@supports[^{]*background[^{]*\{/g,
          '@supports (not (display:block)){'
        );
        await route.fulfill({ response, body });
      });
      await page.goto(locale.path);
      const link = page.locator('[data-slot="pattern-highlight"] a').first();
      await link.scrollIntoViewIfNeeded();
      const measure = () =>
        link.evaluate((element) => {
          const context = document.createElement('canvas').getContext('2d', {
            willReadFrequently: true,
          })!;
          const rgb = (value: string) => {
            context.clearRect(0, 0, 1, 1);
            context.fillStyle = '#000';
            context.fillStyle = value;
            context.fillRect(0, 0, 1, 1);
            return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
          };
          const luminance = (color: number[]) => {
            const [r, g, b] = color.map((channel) => {
              const unit = channel / 255;
              return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
          };
          const style = getComputedStyle(element);
          const hasFill = style.backgroundColor !== 'rgba(0, 0, 0, 0)';
          const surface = rgb(
            hasFill ? style.backgroundColor : getComputedStyle(document.body).backgroundColor
          );
          const [hi, lo] = [luminance(rgb(style.color)), luminance(surface)].sort((x, y) => y - x);
          return {
            image: style.backgroundImage,
            transparent: style.color === 'rgba(0, 0, 0, 0)',
            hasFill,
            ratio: (hi! + 0.05) / (lo! + 0.05),
            outlineStyle: style.outlineStyle,
            outlineWidth: style.outlineWidth,
            outlineRatio: (() => {
              const [top, bottom] = [luminance(rgb(style.outlineColor)), luminance(surface)].sort(
                (x, y) => y - x
              );
              return (top! + 0.05) / (bottom! + 0.05);
            })(),
          };
        });
      const rest = await measure();
      expect(rest.image).toBe('none');
      expect(rest.transparent).toBe(false);
      expect(rest.ratio).toBeGreaterThanOrEqual(4.5);
      await link.focus();
      const focused = await measure();
      expect(focused.image).toBe('none');
      expect(focused.transparent).toBe(false);
      expect(focused.hasFill).toBe(false);
      expect(focused.ratio).toBeGreaterThanOrEqual(4.5);
      // Without the sweep, focus is shown by a solid outline with enough contrast.
      expect(focused.outlineStyle).toBe('solid');
      expect(focused.outlineWidth).toBe('2px');
      expect(focused.outlineRatio).toBeGreaterThanOrEqual(3);
    });
  }
}
