import { cva, type VariantProps } from 'class-variance-authority';

import { Badge } from '@/components/ui/badge';

import type { ReactNode } from 'react';

// The base carries the focus swap's group classes once. They only act inside the link
// (a `group/criterion`), where keyboard focus turns the text into the fill and the fill into the
// text; on an unlinked badge they match nothing. Each state adds its resting colors and its swap.
const complianceBadgeVariants = cva(
  'h-auto rounded-sm font-mono leading-normal font-semibold tracking-wider uppercase group-focus-visible/criterion:ring-2 group-focus-visible/criterion:transition-none group-focus-visible/criterion:duration-0 forced-colors:group-focus-visible/criterion:shadow-reset',
  {
    variants: {
      state: {
        ok: 'bg-success-muted text-success-text group-focus-visible/criterion:bg-success-text group-focus-visible/criterion:text-success-muted group-focus-visible/criterion:ring-success-text',
        warn: 'bg-warning-muted text-warning-text group-focus-visible/criterion:bg-warning-text group-focus-visible/criterion:text-warning-muted group-focus-visible/criterion:ring-warning-text',
        bad: 'bg-destructive-muted text-destructive-text group-focus-visible/criterion:bg-destructive-text group-focus-visible/criterion:text-destructive-muted group-focus-visible/criterion:ring-destructive-text',
      },
    },
  }
);

type ComplianceState = NonNullable<VariantProps<typeof complianceBadgeVariants>['state']>;

type LinkProps =
  | { href?: undefined; hiddenLabel?: never }
  // A linked badge must carry the text a screen reader needs, outside the visible badge.
  | { href: string; hiddenLabel: string };

type Props = {
  state: ComplianceState;
  children: ReactNode;
} & LinkProps;

const icons: Record<ComplianceState, string> = { ok: '✓', warn: '◐', bad: '✕' };

export function ComplianceBadge({ state, children, href, hiddenLabel }: Props) {
  const badge = (
    <Badge data-compliance={state} className={complianceBadgeVariants({ state })}>
      <span aria-hidden="true">{icons[state]}</span>
      {children}
    </Badge>
  );

  if (href === undefined) return badge;

  return (
    <a
      data-slot="compliance-link"
      className="group/criterion no-underline hover:underline hover:underline-offset-3 focus-visible:no-underline focus-visible:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-transparent focus-visible:outline-solid forced-colors:focus-visible:shadow-reset forced-colors:focus-visible:outline-3 forced-colors:focus-visible:outline-highlight"
      href={href}
    >
      {badge}
      <span className="sr-only">{` ${hiddenLabel}`}</span>
    </a>
  );
}
