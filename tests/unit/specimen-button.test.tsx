import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { SpecimenButton } from '@/components/focus/specimen-button';

const unmounts: (() => void)[] = [];

afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount());
});

describe.each([
  { variant: 'inverse', classes: ['rounded-md', 'bg-foreground', 'text-background'] },
  { variant: 'ring', classes: ['rounded-lg', 'px-6', 'py-3.5'] },
  {
    variant: 'gallery',
    classes: ['rounded-full', 'border-2', 'bg-transparent', 'text-foreground'],
  },
] as const)('SpecimenButton $variant variant', ({ variant, classes }) => {
  it('keeps the shared base, explicit variant and caller-owned focus styles', () => {
    const view = render(
      <SpecimenButton
        className="focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring"
        variant={variant}
      >
        Save
      </SpecimenButton>
    );
    unmounts.push(view.unmount);
    const button = screen.getByRole('button', { name: 'Save' });

    expect(button.getAttribute('data-specimen-variant')).toBe(variant);
    expect(button.className.split(/\s+/)).toEqual(
      expect.arrayContaining([
        'h-auto',
        'text-base',
        'font-semibold',
        'transition-none',
        ...classes,
        'focus-visible:outline-3',
        'focus-visible:outline-offset-3',
        'focus-visible:outline-ring',
      ])
    );
  });
});

it.each(['auto', 'light'] as const)(
  'exposes the %s ring surface choice for its scoped colors',
  (surface) => {
    const view = render(
      <SpecimenButton surface={surface} variant="ring">
        Save
      </SpecimenButton>
    );
    unmounts.push(view.unmount);

    expect(screen.getByRole('button', { name: 'Save' }).getAttribute('data-specimen-surface')).toBe(
      surface
    );
  }
);
