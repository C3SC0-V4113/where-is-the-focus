import { Badge } from '@/components/ui/badge';

import type { ReactNode } from 'react';

type ComplianceState = 'ok' | 'warn' | 'bad';

// Inside a link that is a `group/criterion`, keyboard focus swaps the badge's own colors:
// the text becomes the fill and the fill becomes the text.

interface Props {
  state: ComplianceState;
  children: ReactNode;
}

const stateBadges: Record<ComplianceState, (children: ReactNode) => ReactNode> = {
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

export function ComplianceBadge({ state, children }: Props) {
  return stateBadges[state](children);
}
