import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TextLink } from '../../src/components/common/text-link';

const variants = ['prose', 'answer', 'inverse', 'title', 'language', 'footer'] as const;

describe('TextLink', () => {
  it('renders a plain anchor with its slot, destination and accessible name', () => {
    render(<TextLink href="/en/">Home</TextLink>);

    const link = screen.getByRole('link', { name: 'Home' });

    expect(link.tagName).toBe('A');
    expect(link.getAttribute('data-slot')).toBe('text-link');
    expect(link.getAttribute('href')).toBe('/en/');
  });

  it('forwards anchor attributes and merges layout classes from the call site', () => {
    render(
      <TextLink href="/" hrefLang="es" lang="es" aria-current="page" className="w-fit">
        ES
      </TextLink>
    );

    const link = screen.getByRole('link', { name: 'ES' });

    expect(link.getAttribute('hreflang')).toBe('es');
    expect(link.getAttribute('aria-current')).toBe('page');
    expect(link.className.split(/\s+/)).toContain('w-fit');
  });

  it('uses the prose variant by default', () => {
    render(<TextLink href="/">Prose</TextLink>);

    const tokens = screen.getByRole('link').className.split(/\s+/);

    expect(tokens).toContain('text-brand-text');
    expect(tokens).toContain('font-medium');
    expect(tokens).toContain('underline');
  });

  it.each(variants)('carries the Marker built in for the %s variant', (variant) => {
    render(
      <TextLink href="/" variant={variant}>
        Link
      </TextLink>
    );

    const tokens = screen.getByRole('link').className.split(/\s+/);

    // A brand fill with readable words, kept whole across wrapped lines, and nothing animated.
    expect(tokens.some((token) => token.startsWith('focus-visible:bg-brand'))).toBe(true);
    expect(tokens.some((token) => token.startsWith('focus-visible:text-brand'))).toBe(true);
    expect(tokens).toContain('focus-visible:decoration-transparent');
    expect(tokens).toContain('focus-visible:box-decoration-clone');
    expect(tokens).toContain('focus-visible:ring-1');
    expect(tokens).toContain('focus-visible:outline-transparent');
    expect(tokens).toContain('forced-colors:focus-visible:outline-highlight');
    expect(tokens).toContain('forced-colors:focus-visible:shadow-reset');
    expect(tokens.filter((token) => /(^|:)transition/.test(token))).toEqual([]);
  });

  it('flips the Marker to a pale fill with blue words in the inverse variant', () => {
    render(
      <TextLink href="#content" variant="inverse">
        Back
      </TextLink>
    );

    const tokens = screen.getByRole('link').className.split(/\s+/);

    expect(tokens).toContain('focus-visible:bg-brand-foreground');
    expect(tokens).toContain('focus-visible:text-brand');
    expect(tokens).toContain('focus-visible:ring-brand-foreground');
    expect(tokens).not.toContain('focus-visible:bg-brand');
    expect(tokens).not.toContain('focus-visible:text-brand-foreground');
    expect(tokens).not.toContain('focus-visible:ring-brand');
  });

  it('lets the focused language link win over the current-page color', () => {
    render(
      <TextLink href="/" variant="language" aria-current="page">
        ES
      </TextLink>
    );

    const tokens = screen.getByRole('link').className.split(/\s+/);

    expect(tokens).toContain('aria-[current=page]:not-focus-visible:text-foreground');
    expect(tokens).not.toContain('aria-[current=page]:text-foreground');
    expect(tokens).toContain('focus-visible:text-brand-foreground');
  });
});
