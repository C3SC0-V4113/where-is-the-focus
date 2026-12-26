import { Badge } from '@/components/ui/badge';

import type { ReactNode } from 'react';

type ComplianceState = 'ok' | 'warn' | 'bad';

type LinkProps =
  | { href?: undefined; hiddenLabel?: never }
  // A linked badge must carry the text a screen reader needs, outside the visible badge.
  | { href: string; hiddenLabel: string };

type Props = {
  state: ComplianceState;
  children: ReactNode;
} & LinkProps;

type BadgeFor = Record<ComplianceState, (children: ReactNode) => ReactNode>;

const plainBadges: BadgeFor = {
  ok: (children) => (
    <Badge
      data-compliance="ok"
      className="h-auto rounded-sm bg-success-muted font-mono leading-normal font-semibold tracking-wider text-success-text uppercase"
    >
      <span aria-hidden="true">✓</span>
      {children}
    </Badge>
  ),
  warn: (children) => (
    <Badge
      data-compliance="warn"
      className="h-auto rounded-sm bg-warning-muted font-mono leading-normal font-semibold tracking-wider text-warning-text uppercase"
    >
      <span aria-hidden="true">◐</span>
      {children}
    </Badge>
  ),
  bad: (children) => (
    <Badge
      data-compliance="bad"
      className="h-auto rounded-sm bg-destructive-muted font-mono leading-normal font-semibold tracking-wider text-destructive-text uppercase"
    >
      <span aria-hidden="true">✕</span>
      {children}
    </Badge>
  ),
};

// Inside the link (a `group/criterion`), keyboard focus swaps the badge's own colors: the text
// becomes the fill and the fill becomes the text. Unlinked badges get none of it.
const linkedBadges: BadgeFor = {
  ok: (children) => (
    <Badge
      data-compliance="ok"
      className="h-auto rounded-sm bg-success-muted font-mono leading-normal font-semibold tracking-wider text-success-text uppercase group-focus-visible/criterion:bg-success-text group-focus-visible/criterion:text-success-muted group-focus-visible/criterion:ring-2 group-focus-visible/criterion:ring-success-text group-focus-visible/criterion:transition-none group-focus-visible/criterion:duration-0 forced-colors:group-focus-visible/criterion:shadow-reset"
    >
      <span aria-hidden="true">✓</span>
      {children}
    </Badge>
  ),
  warn: (children) => (
    <Badge
      data-compliance="warn"
      className="h-auto rounded-sm bg-warning-muted font-mono leading-normal font-semibold tracking-wider text-warning-text uppercase group-focus-visible/criterion:bg-warning-text group-focus-visible/criterion:text-warning-muted group-focus-visible/criterion:ring-2 group-focus-visible/criterion:ring-warning-text group-focus-visible/criterion:transition-none group-focus-visible/criterion:duration-0 forced-colors:group-focus-visible/criterion:shadow-reset"
    >
      <span aria-hidden="true">◐</span>
      {children}
    </Badge>
  ),
  bad: (children) => (
    <Badge
      data-compliance="bad"
      className="h-auto rounded-sm bg-destructive-muted font-mono leading-normal font-semibold tracking-wider text-destructive-text uppercase group-focus-visible/criterion:bg-destructive-text group-focus-visible/criterion:text-destructive-muted group-focus-visible/criterion:ring-2 group-focus-visible/criterion:ring-destructive-text group-focus-visible/criterion:transition-none group-focus-visible/criterion:duration-0 forced-colors:group-focus-visible/criterion:shadow-reset"
    >
      <span aria-hidden="true">✕</span>
      {children}
    </Badge>
  ),
};

export function ComplianceBadge({ state, children, href, hiddenLabel }: Props) {
  if (href === undefined) return plainBadges[state](children);

  return (
    <a
      data-slot="compliance-link"
      className="group/criterion no-underline hover:underline hover:underline-offset-3 focus-visible:no-underline focus-visible:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-transparent focus-visible:outline-solid forced-colors:focus-visible:shadow-reset forced-colors:focus-visible:outline-3 forced-colors:focus-visible:outline-highlight"
      href={href}
    >
      {linkedBadges[state](children)}
      <span className="sr-only">{` ${hiddenLabel}`}</span>
    </a>
  );
}
