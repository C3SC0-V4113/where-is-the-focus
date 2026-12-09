'use client';

import { useId, useState, type MouseEvent } from 'react';

import { CodeExample } from '@/components/common/code-example';
import { ComplianceBadge } from '@/components/common/compliance-badge';
import { Switch } from '@/components/ui/switch';
import { en, es, type Locale } from '@/i18n/messages';
import { getShopItems } from '@/lib/focus/shop-items';
import { getSnippetCode, snippets } from '@/lib/focus/snippets';
import { cn } from '@/lib/utils';

import { useObscuredCoverage } from '../use-obscured-coverage';

interface Props {
  locale: Locale;
}

const badgeState = {
  complete: 'ok',
  partial: 'warn',
  covered: 'bad',
} as const;

function cancelSampleNavigation(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();
}

export function LabObscured({ locale }: Props) {
  const copy = (locale === 'en' ? en : es).sections.obscured.lab3;
  const items = getShopItems(locale);
  const [scrollPadding, setScrollPadding] = useState(false);
  const switchLabelId = useId();
  const { announcement, bannerRef, fallbackUsed, handleFocus, headerRef, shopRef } =
    useObscuredCoverage({ scrollPadding });
  const snippet = snippets.scroll;
  const css = getSnippetCode(snippet, 'css', locale);
  const tailwind = getSnippetCode(snippet, 'tw', locale);

  const statusCopy = announcement
    ? {
        complete: {
          label: copy.status.completeLabel,
          sentence: copy.status.complete,
        },
        partial: {
          label: copy.status.partialLabel,
          sentence: copy.status.partial,
        },
        covered: {
          label: copy.status.coveredLabel,
          sentence: copy.status.covered,
        },
      }[announcement.status]
    : null;

  return (
    <div className="grid gap-4">
      <label className="inline-flex w-fit cursor-pointer items-center gap-3 text-sm">
        <Switch
          aria-labelledby={switchLabelId}
          checked={scrollPadding}
          onCheckedChange={setScrollPadding}
        />
        <span id={switchLabelId}>{copy.toggle}</span>
      </label>

      <div
        className={cn(
          'h-75 overflow-auto rounded-md border border-border bg-background',
          scrollPadding && 'scroll-pt-15 scroll-pb-14'
        )}
        data-scroll-padding={scrollPadding}
        data-shop
        data-coverage-fallback={fallbackUsed ? 'true' : 'false'}
        ref={shopRef}
      >
        <div
          className="sticky top-0 z-10 flex h-13 items-center justify-between bg-foreground px-4 font-semibold text-background"
          data-shop-header
          ref={headerRef}
        >
          <span>{copy.shop}</span>
          <span>{copy.cart}</span>
        </div>
        <ul
          className="m-0 grid list-none gap-2 px-4 pt-2.5 pb-17.5"
          id="shop-products"
          onFocus={handleFocus}
        >
          {items.map((item) => (
            <li key={item.name}>
              <a
                className="block rounded-md border border-border bg-card px-3 py-2.5 text-card-foreground no-underline"
                data-shop-product
                href="#shop-products"
                onClick={cancelSampleNavigation}
              >
                <span className="block" data-product-name>
                  {item.name}
                </span>
                <span className="block text-sm text-muted-foreground">{item.description}</span>
              </a>
            </li>
          ))}
        </ul>
        <div
          className="sticky bottom-0 z-10 flex h-12 items-center justify-between gap-3 bg-brand px-4 text-sm text-brand-foreground"
          data-cookie-banner
          ref={bannerRef}
        >
          <span>{copy.cookie}</span>
          <button
            className="rounded-md bg-background px-2.5 py-1.5 text-sm font-semibold text-foreground"
            tabIndex={-1}
            type="button"
          >
            {copy.accept}
          </button>
        </div>
      </div>

      <p aria-atomic="true" aria-live="polite" className="min-h-lh text-sm text-muted-foreground">
        {announcement && statusCopy ? (
          <>
            <ComplianceBadge state={badgeState[announcement.status]}>
              {statusCopy.label}
            </ComplianceBadge>{' '}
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
