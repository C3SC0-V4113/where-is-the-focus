import { expect, type Locator, type Page } from '@playwright/test';

export const splitShadowLayers = (boxShadow: string) => boxShadow.split(/,(?![^()]*\))/);

export async function tabToButton(page: Page, button: Locator, errorMessage: string) {
  const maxTabs = await page
    .locator(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]'
    )
    .count();
  for (let index = 0; index <= maxTabs; index += 1) {
    await page.keyboard.press('Tab');
    if (await button.evaluate((element) => element === document.activeElement)) {
      await expect(button).toBeFocused();
      await expect
        .poll(() => button.evaluate((element) => element.matches(':focus-visible')))
        .toBe(true);
      return;
    }
  }
  throw new Error(errorMessage);
}
