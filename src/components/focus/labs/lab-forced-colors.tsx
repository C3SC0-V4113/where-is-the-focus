'use client';

import { useId } from 'react';

import { CodeExample } from '@/components/common/code-example';
import { ComplianceBadge } from '@/components/common/compliance-badge';
import { SpecimenButton } from '@/components/focus/specimen-button';
import { useForcedColorsLab } from '@/components/focus/use-forced-colors-lab';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { en, es, type Locale } from '@/i18n/messages';
import { getSnippetCode, snippets } from '@/lib/focus/snippets';
import { cn } from '@/lib/utils';

import type { ForcedColorsExample } from '@/lib/focus/forced-colors-verdict';

interface Props {
  locale: Locale;
}

const examples: ForcedColorsExample[] = ['shadow-only', 'outline-shadow', 'background-only'];

export function LabForcedColors({ locale }: Props) {
  const copy = (locale === 'en' ? en : es).sections.obscured.lab4;
  const switchId = useId();
  const switchLabelId = useId();
  const { simulated, setSimulated, focusedExample, focus, verdict } = useForcedColorsLab();
  const snippet = snippets.hc;
  const css = getSnippetCode(snippet, 'css', locale);
  const tailwind = getSnippetCode(snippet, 'tw', locale);
  const message = verdict ? copy[verdict.messageKey] : null;
  const buttonIndex = focusedExample ? examples.indexOf(focusedExample) : -1;

  return (
    <div className="grid gap-4">
      <div className="inline-flex w-fit items-center gap-3">
        <Switch
          aria-labelledby={switchLabelId}
          checked={simulated}
          id={switchId}
          onCheckedChange={setSimulated}
        />
        <Label className="cursor-pointer text-sm" htmlFor={switchId} id={switchLabelId}>
          {copy.toggle}
        </Label>
      </div>

      <div
        className={cn(
          'flex flex-wrap gap-3 rounded-md border border-border bg-background p-6 lab-hc-stage',
          simulated && 'lab-hc-border-white lab-hc-bg-black'
        )}
      >
        {examples.map((example, index) => (
          <SpecimenButton
            key={example}
            onFocus={() => focus(example)}
            simulation={simulated ? 'on' : 'off'}
            variant={example}
          >
            {copy.buttons[index]}
          </SpecimenButton>
        ))}
      </div>

      <p
        aria-atomic="true"
        aria-live="polite"
        className="min-h-lh text-sm text-muted-foreground"
        role="status"
      >
        {verdict && message ? (
          <>
            <ComplianceBadge state={verdict.state === 'ok' ? 'ok' : 'bad'}>
              {verdict.state === 'ok' ? copy.pass : copy.fail}
            </ComplianceBadge>{' '}
            «{copy.buttons[buttonIndex]}»{message}
          </>
        ) : (
          copy.initial
        )}
      </p>

      <p className="m-0 text-sm text-muted-foreground">{copy.note}</p>
      <CodeExample css={css} labels={(locale === 'en' ? en : es).codeExample} tailwind={tailwind} />
    </div>
  );
}
