import { expect, type Locator } from '@playwright/test';

/** An island that has not hydrated yet drops clicks and arrow keys, so wait before using it. */
export async function waitForHydration(control: Locator) {
  await expect(control.locator('xpath=ancestor::astro-island[1]')).not.toHaveAttribute('ssr');
}
