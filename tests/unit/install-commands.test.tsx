import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { InstallCommands, installCommands } from '@/components/common/install-commands';
import { getFocusLanguage, setFocusLanguage } from '@/lib/focus-language';

const labels = {
  copy: 'Copiar',
  copied: 'Copiado',
  selectAndCopy: 'Selecciona y copia',
  tabsLabel: 'Forma de instalación',
  cliTab: 'skills CLI',
  claudeTab: 'Claude Code',
  copyCommand: 'Copiar el comando',
  of: 'de',
  claudeHint: 'Claude Code recibe los comandos de uno en uno.',
};

function setClipboard(writeText: ReturnType<typeof vi.fn>) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
}

beforeEach(() => {
  window.localStorage.clear();
  setFocusLanguage('css');
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('InstallCommands', () => {
  it('ships the real repository commands, one per line for Claude Code', () => {
    expect(installCommands.cli).toEqual(['npx skills add C3SC0-V4113/where-is-the-focus']);
    expect(installCommands.claude).toEqual([
      '/plugin marketplace add C3SC0-V4113/where-is-the-focus',
      '/plugin install focus@focus',
    ]);
  });

  it('renders only the selected tab tabbable before hydration', () => {
    const view = renderToString(<InstallCommands labels={labels} />);
    const cliTab = view.match(/<button[^>]*role="tab"[^>]*>skills CLI<\/button>/)?.[0];
    const claudeTab = view.match(/<button[^>]*role="tab"[^>]*>Claude Code<\/button>/)?.[0];

    expect(cliTab).toContain('aria-selected="true"');
    expect(cliTab).toContain('tabindex="0"');
    expect(claudeTab).toContain('aria-selected="false"');
    expect(claudeTab).toContain('tabindex="-1"');
  });

  it('selects tabs with arrow keys, Home and End, and leaves the CSS/Tailwind preference alone', async () => {
    const user = userEvent.setup();
    render(<InstallCommands labels={labels} />);

    const storedBefore = window.localStorage.getItem('foco-lang');
    const tablist = screen.getByRole('tablist', { name: 'Forma de instalación' });
    const cli = within(tablist).getByRole('tab', { name: 'skills CLI' });
    const claude = within(tablist).getByRole('tab', { name: 'Claude Code' });
    expect(cli.getAttribute('aria-selected')).toBe('true');
    expect(cli.getAttribute('tabindex')).toBe('0');
    expect(claude.getAttribute('tabindex')).toBe('-1');

    cli.focus();
    await user.keyboard('{ArrowRight}');
    await screen.findByRole('tab', { name: 'Claude Code', selected: true });
    expect(claude.matches(':focus')).toBe(true);
    await user.keyboard('{Home}');
    await screen.findByRole('tab', { name: 'skills CLI', selected: true });
    await user.keyboard('{End}');
    await screen.findByRole('tab', { name: 'Claude Code', selected: true });

    expect(getFocusLanguage()).toBe('css');
    expect(window.localStorage.getItem('foco-lang')).toBe(storedBefore);
  });

  it('keeps both panels mounted and hides the inactive one from AT', async () => {
    const user = userEvent.setup();
    render(<InstallCommands labels={labels} />);

    expect(screen.getAllByRole('tabpanel', { hidden: true })).toHaveLength(2);
    expect(screen.getByRole('tabpanel', { name: 'skills CLI' })).toBeTruthy();
    expect(screen.queryByRole('tabpanel', { name: 'Claude Code' })).toBeNull();

    await user.click(screen.getByRole('tab', { name: 'Claude Code' }));

    const panel = screen.getByRole('tabpanel', { name: 'Claude Code' });
    expect(within(panel).getAllByTestId('install-command')).toHaveLength(2);
    expect(within(panel).getByText(labels.claudeHint)).toBeTruthy();
    expect(screen.queryByRole('tabpanel', { name: 'skills CLI' })).toBeNull();
  });

  it('keeps the command out of Tab order unless it overflows', async () => {
    render(<InstallCommands labels={labels} />);

    const command = within(screen.getByRole('tabpanel', { name: 'skills CLI' })).getByTestId(
      'install-command'
    );
    expect(command.tagName).toBe('PRE');
    let scrollWidth = 300;
    Object.defineProperties(command, {
      scrollWidth: { configurable: true, get: () => scrollWidth },
      clientWidth: { configurable: true, get: () => 300 },
    });
    window.dispatchEvent(new Event('resize'));
    await waitFor(() => expect(command.getAttribute('tabindex')).toBe('-1'));

    scrollWidth = 320;
    window.dispatchEvent(new Event('resize'));
    await waitFor(() => expect(command.getAttribute('tabindex')).toBe('0'));
  });

  it('copies the skills CLI command and announces it once', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    render(<InstallCommands labels={labels} />);

    await user.click(
      screen.getByRole('button', { name: 'Copiar el comando', description: /^npx skills add/ })
    );

    expect(writeText).toHaveBeenCalledWith('npx skills add C3SC0-V4113/where-is-the-focus');
    const copied = await screen.findByRole('button', { name: 'Copiado' });
    expect(copied.matches(':focus')).toBe(true);
    const statuses = screen.getAllByRole('status');
    expect(statuses).toHaveLength(1);
    expect(statuses[0]!.textContent).toBe('Copiado');
  });

  it('copies each Claude Code command separately, never both at once', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    render(<InstallCommands labels={labels} />);
    await user.click(screen.getByRole('tab', { name: 'Claude Code' }));

    const panel = screen.getByRole('tabpanel', { name: 'Claude Code' });
    const buttons = within(panel).getAllByRole('button');
    expect(buttons).toHaveLength(2);

    await user.click(buttons[0]!);
    expect(writeText).toHaveBeenLastCalledWith(
      '/plugin marketplace add C3SC0-V4113/where-is-the-focus'
    );
    // Only the pressed row shows the feedback.
    expect(buttons[0]!.textContent).toBe('Copiado');
    expect(buttons[1]!.textContent).toBe('Copiar');

    await user.click(buttons[1]!);
    expect(writeText).toHaveBeenLastCalledWith('/plugin install focus@focus');
    expect(writeText).toHaveBeenCalledTimes(2);
    expect(buttons[1]!.textContent).toBe('Copiado');
  });

  it('selects the command and announces the fallback when the clipboard is denied', async () => {
    const user = userEvent.setup();
    setClipboard(vi.fn().mockRejectedValue(new Error('denied')));
    render(<InstallCommands labels={labels} />);
    const selectNodeContents = vi.spyOn(Range.prototype, 'selectNodeContents');

    await user.click(screen.getByRole('button', { name: 'Copiar el comando' }));

    const fallback = await screen.findByRole('button', { name: 'Selecciona y copia' });
    expect(within(fallback).getByText('Selecciona y copia').isConnected).toBe(true);
    expect(selectNodeContents).toHaveBeenCalledOnce();
    const target = selectNodeContents.mock.calls[0]![0] as HTMLElement;
    expect(target.textContent).toBe('npx skills add C3SC0-V4113/where-is-the-focus');
    expect(screen.getAllByRole('status')[0]!.textContent).toBe('Selecciona y copia');
  });

  it('shows the feedback only on the copied command and drops it when the tab changes', async () => {
    const user = userEvent.setup();
    setClipboard(vi.fn().mockResolvedValue(undefined));
    render(<InstallCommands labels={labels} />);
    await user.click(screen.getByRole('tab', { name: 'Claude Code' }));
    const claude = within(screen.getByRole('tabpanel', { name: 'Claude Code' })).getAllByRole(
      'button'
    );

    await user.click(claude[1]!);
    expect(claude[1]!.textContent).toBe('Copiado');
    expect(claude[0]!.textContent).toBe('Copiar');
    expect(claude[0]!.getAttribute('aria-label')).toBe('Copiar el comando 1 de 2');
    expect(claude[1]!.getAttribute('aria-label')).toBeNull();

    await user.click(screen.getByRole('tab', { name: 'skills CLI' }));
    const cli = within(screen.getByRole('tabpanel', { name: 'skills CLI' })).getByRole('button');
    expect(cli.textContent).toBe('Copiar');
    expect(screen.getByRole('status').textContent).toBe('');
    await user.click(screen.getByRole('tab', { name: 'Claude Code' }));
    expect(
      within(screen.getByRole('tabpanel', { name: 'Claude Code' }))
        .getAllByRole('button')
        .map((button) => button.textContent)
    ).toEqual(['Copiar', 'Copiar']);
  });

  it.each([
    ['es', { ...labels }],
    [
      'en',
      {
        ...labels,
        copy: 'Copy',
        copied: 'Copied',
        selectAndCopy: 'Select and copy',
        copyCommand: 'Copy the command',
        of: 'of',
      },
    ],
  ] as const)(
    'keeps the visible label inside the accessible name (%s, idle and after copying)',
    async (_locale, localized) => {
      const user = userEvent.setup();
      setClipboard(vi.fn().mockResolvedValue(undefined));
      render(<InstallCommands labels={localized} />);

      const button = screen.getByRole('button', { name: new RegExp(`^${localized.copy}`) });
      expect(button.getAttribute('aria-label')).toContain(button.textContent);
      await user.click(button);
      const copied = await screen.findByRole('button', { name: localized.copied });
      expect(copied.getAttribute('aria-label') ?? copied.textContent).toContain(copied.textContent);
    }
  );

  it.each([
    ['succeeds', 'Copiado'],
    ['is denied', 'Selecciona y copia'],
  ] as const)(
    'does not show the previous result on a second command whose copy is pending and then %s',
    async (outcome, expected) => {
      const user = userEvent.setup();
      let settle!: (fail: boolean) => void;
      const writeText = vi
        .fn()
        .mockResolvedValueOnce(undefined)
        .mockReturnValueOnce(
          new Promise<void>((resolve, reject) => {
            settle = (fail) => (fail ? reject(new Error('denied')) : resolve());
          })
        );
      setClipboard(writeText);
      render(<InstallCommands labels={labels} />);
      await user.click(screen.getByRole('tab', { name: 'Claude Code' }));
      const buttons = within(screen.getByRole('tabpanel', { name: 'Claude Code' })).getAllByRole(
        'button'
      );

      await user.click(buttons[0]!);
      expect(buttons[0]!.textContent).toBe('Copiado');
      await user.click(buttons[1]!);

      // Pending: neither button reports a result and the live region is empty.
      expect(buttons[0]!.textContent).toBe('Copiar');
      expect(buttons[1]!.textContent).toBe('Copiar');
      expect(screen.getByRole('status').textContent).toBe('');

      await act(async () => {
        settle(outcome === 'is denied');
        await Promise.resolve();
      });
      await waitFor(() => expect(buttons[1]!.textContent).toBe(expected));
      expect(buttons[0]!.textContent).toBe('Copiar');
      expect(screen.getByRole('status').textContent).toBe(expected);
    }
  );

  it('drops a pending result that settles after the tab changed', async () => {
    const user = userEvent.setup();
    let settle!: () => void;
    setClipboard(
      vi.fn().mockReturnValue(
        new Promise<void>((resolve) => {
          settle = resolve;
        })
      )
    );
    render(<InstallCommands labels={labels} />);
    await user.click(screen.getByRole('button', { name: 'Copiar el comando' }));
    await user.click(screen.getByRole('tab', { name: 'Claude Code' }));
    await act(async () => {
      settle();
      await Promise.resolve();
    });

    expect(screen.getByRole('status').textContent).toBe('');
    for (const button of screen.getAllByRole('button', { hidden: true })) {
      expect(button.textContent).toBe('Copiar');
    }
  });
});
