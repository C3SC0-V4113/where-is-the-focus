import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { SpecimenButton } from '@/components/focus/specimen-button';
import { buttonVariants as shadcnButtonVariants } from '@/components/ui/button';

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

it('draws its own focus: it opts out of the primitive focus rules and carries none of the primitive ring classes', () => {
  const view = render(<SpecimenButton variant="inverse">Save</SpecimenButton>);
  unmounts.push(view.unmount);
  const button = screen.getByRole('button', { name: 'Save' });
  const classes = button.className.split(/\s+/);

  expect(button.getAttribute('data-focus')).toBe('custom');
  expect(button.getAttribute('data-slot')).toBe('button');
  // No class of the focus, outline or transition families survives from the shadcn button; only the
  // specimen's own variant classes may use them.
  const inherited = shadcnButtonVariants({ variant: 'default', size: 'default' }).split(/\s+/);
  const leaked = inherited.filter(
    (name) =>
      classes.includes(name) && /^(?:[a-z-]*:)*(?:focus-visible:|outline-|transition)/.test(name)
  );
  expect(leaked).toEqual([]);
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

const effectiveClasses = {
  'shadow-only': {
    off: `focus-visible:outline-none not-forced-colors:focus-visible:lab-hc-double-shadow
      forced-colors:focus-visible:outline-none forced-colors:focus-visible:lab-hc-no-shadow`,
    on: 'not-forced-colors:focus-visible:lab-hc-no-shadow forced-colors:focus-visible:outline-none',
  },
  'outline-shadow': {
    off: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid
      focus-visible:outline-transparent not-forced-colors:focus-visible:lab-hc-double-shadow
      forced-colors:focus-visible:outline-3 forced-colors:focus-visible:outline-offset-2
      forced-colors:focus-visible:lab-hc-outline-highlight forced-colors:focus-visible:lab-hc-no-shadow`,
    on: `not-forced-colors:focus-visible:lab-hc-outline-cyan not-forced-colors:focus-visible:lab-hc-no-shadow
      forced-colors:focus-visible:outline-3 forced-colors:focus-visible:lab-hc-outline-highlight`,
  },
  'background-only': {
    off: `focus-visible:outline-none focus-visible:lab-hc-no-shadow not-forced-colors:focus-visible:bg-brand
      forced-colors:focus-visible:outline-none forced-colors:focus-visible:lab-hc-no-shadow`,
    on: `not-forced-colors:focus-visible:lab-hc-bg-black not-forced-colors:focus-visible:lab-hc-no-shadow
      forced-colors:focus-visible:outline-none forced-colors:focus-visible:lab-hc-no-shadow`,
  },
} as const;

const simulatedClasses = [
  'lab-hc-bg-black',
  'text-specimen-paper',
  'lab-hc-border-white',
  'focus-visible:lab-hc-border-white',
  'hover:lab-hc-bg-black',
];

for (const variant of Object.keys(effectiveClasses) as (keyof typeof effectiveClasses)[]) {
  for (const simulation of ['off', 'on'] as const) {
    it(`SpecimenButton Lab 4 ${variant} composes ${simulation} styles`, () => {
      const view = render(
        <SpecimenButton simulation={simulation} variant={variant}>
          Lab 4
        </SpecimenButton>
      );
      unmounts.push(view.unmount);
      const classes = screen.getByRole('button', { name: 'Lab 4' }).className.split(/\s+/);
      const expected = effectiveClasses[variant][simulation].split(/\s+/);
      if (simulation === 'on') expected.push(...simulatedClasses);
      expect(classes).toEqual(expect.arrayContaining(expected));
      expect(classes).not.toContain('forced-colors:focus-visible:lab-hc-outline-cyan');
    });
  }
}
