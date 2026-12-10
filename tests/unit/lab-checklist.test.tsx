import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { en, es } from '@/i18n/messages';

import type { Locale } from '@/i18n/messages';

const locales = [
  { locale: 'es', of: 'de', progress: 'Progreso de la lista de comprobación', messages: es },
  { locale: 'en', of: 'of', progress: 'Checklist progress', messages: en },
] as const;

let unmount: (() => void) | undefined;

async function renderLab(locale: Locale) {
  vi.resetModules();
  const { LabChecklist } = await import('@/components/focus/labs/lab-checklist');
  ({ unmount } = render(<LabChecklist locale={locale} />));
}

describe.each(locales)('LabChecklist ($locale)', ({ locale, of, progress, messages }) => {
  const items = messages.sections.checklist.items;

  const checkedStates = () =>
    screen.getAllByRole('checkbox').map((box) => box.getAttribute('aria-checked') === 'true');

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    unmount?.();
    vi.restoreAllMocks();
  });

  it('renders a list of 8 unchecked checkboxes with an accessible name and a hint', async () => {
    await renderLab(locale);

    expect(screen.getAllByRole('listitem')).toHaveLength(8);
    expect(checkedStates()).toEqual(Array.from({ length: 8 }, () => false));
    expect(
      screen.getByRole('checkbox', { name: items[5].text, description: items[5].hint })
    ).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: progress }).getAttribute('aria-valuenow')).toBe(
      '0'
    );
    expect(screen.getByText(`0 ${of} 8`)).toBeTruthy();
  });

  it('checks from the label, updates the progress and persists the list', async () => {
    const user = userEvent.setup();
    await renderLab(locale);

    await user.click(screen.getByText(items[5].text));
    await user.click(screen.getByText(items[7].text));

    expect(checkedStates()).toEqual([false, false, false, false, false, true, false, true]);
    expect(screen.getByText(`2 ${of} 8`)).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: progress }).getAttribute('aria-valuenow')).toBe(
      '2'
    );
    expect(JSON.parse(localStorage.getItem('foco-check') ?? 'null')).toEqual(checkedStates());

    await user.click(screen.getByText(items[5].text));
    expect(checkedStates()[5]).toBe(false);
    expect(screen.getByText(`1 ${of} 8`)).toBeTruthy();
  });

  it('respects a list stored in the artifact format', async () => {
    localStorage.setItem(
      'foco-check',
      JSON.stringify([true, true, true, false, false, false, false, false])
    );
    await renderLab(locale);

    expect(checkedStates()).toEqual([true, true, true, false, false, false, false, false]);
    expect(screen.getByText(`3 ${of} 8`)).toBeTruthy();
  });
});
