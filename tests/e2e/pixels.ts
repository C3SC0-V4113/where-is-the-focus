import type { Page } from '@playwright/test';

export interface PixelCount {
  total: number;
  matches: number[];
}

// Counts the pixels of a PNG that are within `tolerance` (per channel) of each CSS color.
// Computed styles can report the right values while an engine paints something else, so
// painted-pixel checks read the real screenshot.
export async function countPixels(
  page: Page,
  png: Buffer,
  colors: string[],
  tolerance = 8
): Promise<PixelCount> {
  return page.evaluate(
    async ({ base64, list, tol }) => {
      const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d', { willReadFrequently: true })!;
      context.drawImage(bitmap, 0, 0);
      const data = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      const swatch = document.createElement('canvas').getContext('2d', {
        willReadFrequently: true,
      })!;
      const targets = list.map((value) => {
        swatch.clearRect(0, 0, 1, 1);
        swatch.fillStyle = '#000';
        swatch.fillStyle = value;
        swatch.fillRect(0, 0, 1, 1);
        return Array.from(swatch.getImageData(0, 0, 1, 1).data.slice(0, 3));
      });
      const matches = targets.map(() => 0);
      for (let index = 0; index < data.length; index += 4) {
        targets.forEach((target, position) => {
          if (
            Math.abs(data[index]! - target[0]!) <= tol &&
            Math.abs(data[index + 1]! - target[1]!) <= tol &&
            Math.abs(data[index + 2]! - target[2]!) <= tol
          )
            matches[position]! += 1;
        });
      }
      return { total: bitmap.width * bitmap.height, matches };
    },
    { base64: png.toString('base64'), list: colors, tol: tolerance }
  );
}

// Resolves a custom property (or any color value) to the color the page actually uses.
export async function resolveColor(page: Page, value: string) {
  return page.evaluate((input) => {
    const probe = document.createElement('span');
    probe.style.color = input;
    document.body.append(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    return resolved;
  }, value);
}
