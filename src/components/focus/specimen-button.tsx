import { cva, type VariantProps } from 'class-variance-authority';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import type { ComponentProps } from 'react';

const buttonVariants = cva('h-auto text-base font-semibold transition-none', {
  variants: {
    variant: {
      inverse: 'rounded-md border-0 bg-foreground px-5 py-3 text-background',
      ring: 'rounded-lg border-0 px-6 py-3.5',
      gallery:
        'min-h-0 cursor-pointer rounded-full border-2 border-foreground bg-transparent px-5.5 py-3 font-sans text-foreground hover:bg-foreground/10 motion-safe:transition-surface motion-safe:duration-150',
      'shadow-only':
        'lab-hc-shadow-only rounded-lg border-0 bg-specimen-ink px-4 py-3 text-sm text-specimen-paper hover:bg-specimen-ink',
      'outline-shadow':
        'lab-hc-outline-shadow rounded-lg border-0 bg-specimen-ink px-4 py-3 text-sm text-specimen-paper hover:bg-specimen-ink',
      'background-only':
        'lab-hc-background-only rounded-lg border-0 bg-specimen-ink px-4 py-3 text-sm text-specimen-paper hover:bg-specimen-ink',
    },
    surface: {
      auto: '',
      light: '',
    },
    simulation: {
      off: '',
      on: 'lab-hc-simulated',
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
  ],
  defaultVariants: { surface: 'auto', simulation: 'off' },
});

type SpecimenVariant = NonNullable<VariantProps<typeof buttonVariants>['variant']>;
type SpecimenSurface = NonNullable<VariantProps<typeof buttonVariants>['surface']>;
type SpecimenSimulation = NonNullable<VariantProps<typeof buttonVariants>['simulation']>;

type SpecimenButtonProps = Omit<ComponentProps<typeof Button>, 'variant'> & {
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
  return (
    <Button
      {...props}
      className={cn(buttonVariants({ surface, variant, simulation }), className)}
      variant="default"
    />
  );
}
