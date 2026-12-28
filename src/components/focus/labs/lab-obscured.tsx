'use client';

import { useId, useState, type MouseEvent } from 'react';

import { CodeExample } from '@/components/common/code-example';
import { ComplianceBadge } from '@/components/common/compliance-badge';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { en, es, type Locale } from '@/i18n/messages';
import { getShopItems } from '@/lib/focus/shop-items';
import { getSnippetCode, snippets } from '@/lib/focus/snippets';
import { cn } from '@/lib/utils';

import { useObscuredCoverage } from '../use-obscured-coverage';

import type { CoverageStatus } from '@/lib/focus/coverage';

interface Props {
  locale: Locale;
}

type StatusCopy = {
  completeLabel: string;
  partialLabel: string;
  coveredLabel: string;
  complete: string;
  partial: string;
  covered: string;
};

function getStatusCopy(status: CoverageStatus, copy: StatusCopy) {
  return (
    {
      complete: { badge: 'ok', label: copy.completeLabel, sentence: copy.complete },
      partial: { badge: 'warn', label: copy.partialLabel, sentence: copy.partial },
      covered: { badge: 'bad', label: copy.coveredLabel, sentence: copy.covered },
    } as const
  )[status];
}

function cancelSampleNavigation(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();
}

export function LabObscured({ locale }: Props) {
  const copy = (locale === 'en' ? en : es).sections.obscured.lab3;
  const items = getShopItems(locale);
  const [scrollPadding, setScrollPadding] = useState(false);
  const switchId = useId();
  const switchLabelId = useId();
  const { announcement, bannerRef, fallbackUsed, handleFocus, handleScroll, headerRef, shopRef } =
    useObscuredCoverage({ scrollPadding });
  const snippet = snippets.scroll;
  const css = getSnippetCode(snippet, 'css', locale);
  const tailwind = getSnippetCode(snippet, 'tw', locale);

  const statusCopy = announcement ? getStatusCopy(announcement.status, copy.status) : null;

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-1.5">
        <Switch
          aria-labelledby={switchLabelId}
          checked={scrollPadding}
          id={switchId}
          onCheckedChange={setScrollPadding}
        />
        <Label className="cursor-pointer text-sm" htmlFor={switchId} id={switchLabelId}>
          {copy.toggle}
        </Label>
      </div>

      <div
        className={cn(
          'h-75 overflow-auto rounded-md border border-border bg-background',
          scrollPadding && 'scroll-pt-(--header-h) scroll-pb-(--banner-h)'
        )}
        data-coverage-fallback={fallbackUsed ? 'true' : 'false'}
        onScroll={handleScroll}
        ref={shopRef}
      >
        <div
          className="sticky top-0 z-10 flex h-13 items-center justify-between bg-foreground px-4 font-semibold text-background"
          ref={headerRef}
        >
          <span>{copy.shop}</span>
          <span>{copy.cart}</span>
        </div>
        <ul className="m-0 grid list-none grid-cols-1 gap-2 px-4 pt-2.5 pb-17.5" id="shop-products">
          {items.map((item) => (
            <li key={item.name}>
              <a
                className="block rounded-md border border-border bg-card px-3 py-2.5 text-card-foreground no-underline"
                href="#shop-products"
                onFocus={(event) => void handleFocus(event, item.name)}
                onClick={cancelSampleNavigation}
              >
                <span className="block">{item.name}</span>
                <span className="block text-sm text-muted-foreground">{item.description}</span>
              </a>
            </li>
          ))}
        </ul>
        <div
          className="sticky bottom-0 z-10 flex min-h-12 flex-wrap items-center justify-between gap-3 bg-brand px-4 py-2 text-sm text-brand-foreground"
          ref={bannerRef}
        >
          <span className="min-w-0 flex-1 basis-32">{copy.cookie}</span>
          <span
            aria-hidden="true"
            className="shrink-0 rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground"
          >
            {copy.accept}
          </span>
        </div>
      </div>

      <p aria-atomic="true" aria-live="polite" className="min-h-lh text-sm text-muted-foreground">
        {announcement && statusCopy ? (
          <>
            <ComplianceBadge state={statusCopy.badge}>{statusCopy.label}</ComplianceBadge>{' '}
            <strong>{announcement.name}</strong> {statusCopy.sentence}
          </>
        ) : (
          copy.initial
        )}
      </p>

      <CodeExample css={css} labels={(locale === 'en' ? en : es).codeExample} tailwind={tailwind} />
    </div>
  );
}
