import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';

import { buttonVariants as shadcnButtonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import type { ComponentProps } from 'react';

// The shadcn button's own classes for the default variant and size, minus every class of the
// families that draw or animate focus: all `focus-visible:*`, `outline-*` and `transition*` classes.
// A specimen draws its own focus, so it must inherit none of them, whatever a CLI update adds.
// Derived, not copied: the rest of the button still follows the CLI.
const focusFamily = /^(?:[a-z-]*:)*(?:focus-visible:|outline-|transition)/;
const specimenBase = shadcnButtonVariants({ variant: 'default', size: 'default' })
  .split(/\s+/)
  .filter((name) => !focusFamily.test(name))
  .join(' ');

const buttonVariants = cva(
  'h-auto max-w-full text-base font-semibold whitespace-normal break-words transition-none',
  {
    variants: {
      variant: {
        inverse: 'rounded-md border-0 bg-foreground px-5 py-3 text-background',
        ring: 'rounded-lg border-0 px-6 py-3.5',
        gallery:
          'min-h-0 cursor-pointer rounded-full border-2 border-foreground bg-transparent px-5.5 py-3 font-sans text-foreground hover:bg-foreground/10 motion-safe:transition-surface motion-safe:duration-150',
        'shadow-only':
          'rounded-lg border-0 bg-specimen-ink px-4 py-3 text-sm text-specimen-paper hover:bg-specimen-ink focus-visible:outline-none not-forced-colors:focus-visible:lab-hc-double-shadow forced-colors:focus-visible:outline-none forced-colors:focus-visible:lab-hc-no-shadow',
        'outline-shadow':
          'rounded-lg border-0 bg-specimen-ink px-4 py-3 text-sm text-specimen-paper hover:bg-specimen-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-transparent not-forced-colors:focus-visible:lab-hc-double-shadow forced-colors:focus-visible:outline-3 forced-colors:focus-visible:outline-offset-2 forced-colors:focus-visible:lab-hc-outline-highlight forced-colors:focus-visible:lab-hc-no-shadow',
        'background-only':
          'rounded-lg border-0 bg-specimen-ink px-4 py-3 text-sm text-specimen-paper hover:bg-specimen-ink focus-visible:outline-none focus-visible:lab-hc-no-shadow not-forced-colors:focus-visible:bg-brand forced-colors:focus-visible:outline-none forced-colors:focus-visible:lab-hc-no-shadow',
      },
      surface: {
        auto: '',
        light: '',
      },
      simulation: {
        off: '',
        on: '',
      },
    },
    compoundVariants: [
      {
        variant: 'ring',
        surface: 'auto',
        class: 'bg-specimen-paper text-specimen-ink hover:bg-specimen-paper',
      },
      {
        variant: 'ring',
        surface: 'light',
        class: 'bg-specimen-ink text-specimen-paper hover:bg-specimen-ink',
      },
      {
        variant: ['shadow-only', 'outline-shadow', 'background-only'],
        simulation: 'on',
        class:
          'border bg-specimen-ink text-specimen-paper lab-hc-bg-black lab-hc-border-white focus-visible:lab-hc-border-white hover:lab-hc-bg-black',
      },
      {
        variant: ['shadow-only', 'outline-shadow', 'background-only'],
        simulation: 'on',
        class: 'not-forced-colors:focus-visible:lab-hc-no-shadow',
      },
      {
        variant: 'outline-shadow',
        simulation: 'on',
        class:
          'not-forced-colors:focus-visible:lab-hc-outline-cyan forced-colors:focus-visible:outline-3 forced-colors:focus-visible:lab-hc-outline-highlight',
      },
      {
        variant: 'background-only',
        simulation: 'on',
        class: 'not-forced-colors:focus-visible:lab-hc-bg-black',
      },
    ],
    defaultVariants: { surface: 'auto', simulation: 'off' },
  }
);

type SpecimenVariant = NonNullable<VariantProps<typeof buttonVariants>['variant']>;
type SpecimenSurface = NonNullable<VariantProps<typeof buttonVariants>['surface']>;
type SpecimenSimulation = NonNullable<VariantProps<typeof buttonVariants>['simulation']>;

type SpecimenButtonProps = ComponentProps<typeof ButtonPrimitive> & {
  variant: SpecimenVariant;
  surface?: SpecimenSurface;
  simulation?: SpecimenSimulation;
};

export function SpecimenButton({
  className,
  surface,
  variant,
  simulation,
  ...props
}: SpecimenButtonProps) {
  // data-focus="custom" keeps the site's primitive focus rules (focus.css) off this button.
  return (
    <ButtonPrimitive
      data-focus="custom"
      data-slot="button"
      {...props}
      className={cn(specimenBase, buttonVariants({ surface, variant, simulation }), className)}
    />
  );
}
