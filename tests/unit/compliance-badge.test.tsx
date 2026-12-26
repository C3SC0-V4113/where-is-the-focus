import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ComplianceBadge } from '../../src/components/common/compliance-badge';

import type { ComponentProps } from 'react';

const states = [
  {
    state: 'ok',
    label: 'Cumple',
    glyph: '✓',
    classes: ['bg-success-muted', 'text-success-text'],
  },
  {
    state: 'warn',
    label: 'Parcial',
    glyph: '◐',
    classes: ['bg-warning-muted', 'text-warning-text'],
  },
  {
    state: 'bad',
    label: 'No cumple',
    glyph: '✕',
    classes: ['bg-destructive-muted', 'text-destructive-text'],
  },
] as const;

describe('ComplianceBadge', () => {
  it.each(states)('renders the $state state with its decorative glyph and tokens', (state) => {
    render(<ComplianceBadge state={state.state}>{state.label}</ComplianceBadge>);

    const badge = screen.getByText(state.label, { selector: '[data-slot="badge"]' });
    const glyph = screen.getByText(state.glyph, { selector: '[aria-hidden="true"]' });
    const classTokens = badge.className.split(/\s+/);

    expect(badge.getAttribute('data-slot')).toBe('badge');
    expect(badge.textContent).toBe(`${state.glyph}${state.label}`);
    expect(glyph.getAttribute('aria-hidden')).toBe('true');
    expect(classTokens).toContain(state.classes[0]);
    expect(classTokens).toContain(state.classes[1]);
    expect(classTokens).toContain('uppercase');
  });
});

describe('ComplianceBadge without href', () => {
  it.each(states)('renders no anchor and no link-only classes ($state)', (state) => {
    render(<ComplianceBadge state={state.state}>{state.label}</ComplianceBadge>);

    expect(screen.queryByRole('link')).toBeNull();
    expect(document.body.innerHTML).not.toContain('<a');
    expect(document.body.innerHTML).not.toContain('group-focus-visible');
    expect(document.body.innerHTML).not.toContain('sr-only');
  });
});

describe('ComplianceBadge with href', () => {
  it.each(states)('wraps the badge in a link whose name adds the hidden text ($state)', (state) => {
    render(
      <ComplianceBadge
        state={state.state}
        href="https://example.com/criterion"
        hiddenLabel="Focus Visible, met"
      >
        2.4.7
      </ComplianceBadge>
    );

    const link = screen.getByRole('link', { name: /^2\.4\.7\s*Focus Visible, met$/ });
    const badge = screen.getByText('2.4.7', { selector: '[data-slot="badge"]' });
    const hidden = screen.getByText('Focus Visible, met');

    expect(link.getAttribute('href')).toBe('https://example.com/criterion');
    expect(link.className.split(/\s+/)).toContain('group/criterion');
    expect(link.contains(badge)).toBe(true);
    // The hidden text is read, but it is not part of the visible badge.
    expect(link.contains(hidden)).toBe(true);
    expect(badge.contains(hidden)).toBe(false);
    expect(hidden.className.split(/\s+/)).toContain('sr-only');
  });

  it.each(states)(
    'swaps its own colors on link focus and resets the shadow in forced colors ($state)',
    (state) => {
      render(
        <ComplianceBadge state={state.state} href="/x" hiddenLabel="t, s">
          {state.label}
        </ComplianceBadge>
      );

      const tokens = screen
        .getByText(state.label, { selector: '[data-slot="badge"]' })
        .className.split(/\s+/);
      const color = { ok: 'success', warn: 'warning', bad: 'destructive' }[state.state];

      expect(tokens).toContain(`group-focus-visible/criterion:bg-${color}-text`);
      expect(tokens).toContain(`group-focus-visible/criterion:text-${color}-muted`);
      expect(tokens).toContain('group-focus-visible/criterion:duration-0');
      expect(tokens).toContain('forced-colors:group-focus-visible/criterion:shadow-reset');
    }
  );

  it('keeps the outline and the forced-colors outline on the link', () => {
    render(
      <ComplianceBadge state="ok" href="/x" hiddenLabel="t, s">
        1.4.11
      </ComplianceBadge>
    );

    const tokens = screen.getByRole('link').className.split(/\s+/);

    expect(tokens).toContain('focus-visible:outline-transparent');
    expect(tokens).toContain('focus-visible:outline-offset-2');
    expect(tokens).toContain('forced-colors:focus-visible:outline-highlight');
    expect(tokens).toContain('forced-colors:focus-visible:shadow-reset');
  });
});

// A linked badge cannot omit its hidden text, and an unlinked one cannot carry it.
type BadgeProps = ComponentProps<typeof ComplianceBadge>;
// @ts-expect-error href needs hiddenLabel
export const missing: BadgeProps = { state: 'ok', href: '/x', children: '1' };
// @ts-expect-error hiddenLabel needs href
export const orphan: BadgeProps = { state: 'ok', hiddenLabel: 't', children: '1' };
