import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { SpecimenButton } from '@/components/focus/specimen-button';

const unmounts: (() => void)[] = [];

afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount());
});

describe.each([
  { variant: 'inverse', classes: ['rounded-md', 'bg-foreground', 'text-background'] },
  {
    variant: 'ring',
    classes: [
      'rounded-lg',
      'px-6',
      'py-3.5',
      'bg-specimen-paper',
      'text-specimen-ink',
      'hover:bg-specimen-paper',
    ],
  },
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

it.each([
  {
    surface: 'auto',
    classes: ['bg-specimen-paper', 'text-specimen-ink', 'hover:bg-specimen-paper'],
  },
  {
    surface: 'light',
    classes: ['bg-specimen-ink', 'text-specimen-paper', 'hover:bg-specimen-ink'],
  },
] as const)(
  'applies fixed specimen colors for the $surface ring surface',
  ({ surface, classes }) => {
    const view = render(
      <SpecimenButton surface={surface} variant="ring">
        Save
      </SpecimenButton>
    );
    unmounts.push(view.unmount);
    const button = screen.getByRole('button', { name: 'Save' });
    const buttonClasses = button.className.split(/\s+/);

    expect(buttonClasses).toEqual(expect.arrayContaining([...classes]));
    expect(buttonClasses).not.toContain('bg-primary');
    expect(buttonClasses).not.toContain('text-primary-foreground');
    expect(buttonClasses).not.toContain('hover:bg-primary/80');
    expect(buttonClasses).not.toContain('bg-background');
    expect(buttonClasses).not.toContain('bg-foreground');
    expect(buttonClasses).not.toContain('text-foreground');
    expect(buttonClasses).not.toContain('text-background');
  }
);
