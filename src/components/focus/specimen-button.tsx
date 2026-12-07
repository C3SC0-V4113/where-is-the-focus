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
    },
    surface: {
      auto: 'bg-background text-foreground',
      light: 'bg-foreground text-background',
    },
  },
});

type SpecimenVariant = NonNullable<VariantProps<typeof buttonVariants>['variant']>;
type SpecimenSurface = NonNullable<VariantProps<typeof buttonVariants>['surface']>;

type SpecimenButtonProps = Omit<ComponentProps<typeof Button>, 'variant'> & {
  variant: SpecimenVariant;
  surface?: SpecimenSurface;
};

export function SpecimenButton({ className, surface, variant, ...props }: SpecimenButtonProps) {
  return (
    <Button
      {...props}
      className={cn(buttonVariants({ surface, variant }), className)}
      data-specimen-surface={surface}
      data-specimen-variant={variant}
      variant="default"
    />
  );
}
