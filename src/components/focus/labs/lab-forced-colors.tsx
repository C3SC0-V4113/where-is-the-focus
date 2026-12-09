'use client';

import { useId, useState, type FocusEvent } from 'react';

import { CodeExample } from '@/components/common/code-example';
import { ComplianceBadge } from '@/components/common/compliance-badge';
import { SpecimenButton } from '@/components/focus/specimen-button';
import { Switch } from '@/components/ui/switch';
import { en, es, type Locale } from '@/i18n/messages';
import {
  getForcedColorsVerdict,
  type ForcedColorsExample,
} from '@/lib/focus/forced-colors-verdict';
import { getSnippetCode, snippets } from '@/lib/focus/snippets';

interface Props {
  locale: Locale;
}

const examples: ForcedColorsExample[] = ['shadow-only', 'outline-shadow', 'background-only'];

export function LabForcedColors({ locale }: Props) {
  const copy = (locale === 'en' ? en : es).sections.obscured.lab4;
  const switchLabelId = useId();
  const [simulated, setSimulated] = useState(false);
  const [focusedExample, setFocusedExample] = useState<ForcedColorsExample | null>(null);
  const snippet = snippets.hc;
  const css = getSnippetCode(snippet, 'css', locale);
  const tailwind = getSnippetCode(snippet, 'tw', locale);
  const verdict = focusedExample ? getForcedColorsVerdict(focusedExample, simulated) : null;
  const message = verdict ? copy[verdict.messageKey] : null;
  const buttonIndex = focusedExample ? examples.indexOf(focusedExample) : -1;

  function handleFocus(event: FocusEvent<HTMLDivElement>) {
    const button = event.target.closest<HTMLButtonElement>('[data-lab-hc-example]');
    if (!button) return;
    const example = button.dataset.labHcExample;
    if (example && examples.includes(example as ForcedColorsExample)) {
      setFocusedExample(example as ForcedColorsExample);
    }
  }

  return (
    <div className="grid gap-4">
      <label className="inline-flex w-fit cursor-pointer items-center gap-3 text-sm">
        <Switch
          aria-labelledby={switchLabelId}
          checked={simulated}
          onCheckedChange={setSimulated}
        />
        <span id={switchLabelId}>{copy.toggle}</span>
      </label>

      <div
        className="flex flex-wrap gap-3 rounded-md border border-border bg-background p-6"
        data-lab-hc-stage
        data-simulated={String(simulated)}
        onFocus={handleFocus}
      >
        {examples.map((example, index) => (
          <SpecimenButton
            data-lab-hc-example={example}
            key={example}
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
        data-lab-hc-verdict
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
