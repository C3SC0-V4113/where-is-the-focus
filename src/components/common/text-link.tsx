import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';

import type { ComponentProps } from 'react';

/**
 * The Marker: a solid brand fill behind the words, complete on the first frame. It lives here,
 * in the component, so every text link focuses the same way without a data attribute or a
 * stylesheet rule. `box-decoration-clone` keeps the fill whole when the link wraps, the 1px ring
 * bleeds the fill past the words, and the transparent outline gives forced colors something to
 * turn into `Highlight`.
 */
const marker =
  'focus-visible:rounded-xs focus-visible:bg-brand focus-visible:text-brand-foreground focus-visible:decoration-transparent focus-visible:box-decoration-clone focus-visible:ring-1 focus-visible:ring-brand focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-solid focus-visible:outline-transparent forced-colors:focus-visible:ring-0 forced-colors:focus-visible:outline-3 forced-colors:focus-visible:outline-highlight';

const textLinkVariants = cva(marker, {
  variants: {
    variant: {
      /** Links in prose and in "More:" lines. */
      prose: 'font-medium text-brand-text underline underline-offset-3',
      /** Links inside FAQ answers: they keep the answer's color. */
      answer: 'underline underline-offset-3 hover:text-foreground',
      /** The link on the blue closing section: the marker flips to a pale fill with blue words. */
      inverse:
        'rounded-sm font-medium text-brand-foreground underline underline-offset-4 focus-visible:bg-brand-foreground focus-visible:text-brand focus-visible:ring-brand-foreground',
      /** Rule titles: quiet at rest, a brand underline on hover. */
      title: 'text-foreground decoration-border underline-offset-4 hover:decoration-brand-text',
      /** The language switch: a small hit area, with the current language underlined. */
      language:
        'inline-flex min-h-7 min-w-7 items-center justify-center rounded-xs px-1.5 py-1 text-sm font-medium text-muted-foreground no-underline underline-offset-4 hover:text-foreground aria-[current=page]:not-focus-visible:text-foreground aria-[current=page]:underline aria-[current=page]:decoration-1',
      /** Footer link lists, which set their own weight. */
      footer: 'text-brand-text underline underline-offset-3',
    },
  },
  defaultVariants: {
    variant: 'prose',
  },
});

function TextLink({
  className,
  variant,
  ...props
}: ComponentProps<'a'> & VariantProps<typeof textLinkVariants>) {
  return (
    <a data-slot="text-link" className={cn(textLinkVariants({ variant }), className)} {...props} />
  );
}

export { TextLink, textLinkVariants };
