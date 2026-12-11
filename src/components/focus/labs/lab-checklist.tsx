'use client';

import { useId } from 'react';

import { RichText } from '@/components/common/rich-text';
import { useChecklist } from '@/components/focus/use-checklist';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Progress, ProgressValue } from '@/components/ui/progress';
import { en, es, type Locale } from '@/i18n/messages';

interface Props {
  locale: Locale;
}

export function LabChecklist({ locale }: Props) {
  const copy = (locale === 'en' ? en : es).sections.checklist;
  const idPrefix = useId();
  const { checked, count, total, setChecked } = useChecklist();
  const progressText = `${count} ${copy.of} ${total}`;

  return (
    <div className="grid gap-4">
      <Progress
        aria-label={copy.progressLabel}
        getAriaValueText={() => progressText}
        max={total}
        value={count}
      >
        <ProgressValue className="ml-0 font-mono text-xs text-foreground">
          {() => progressText}
        </ProgressValue>
      </Progress>

      <ul className="m-0 grid list-none gap-3.5 p-0">
        {copy.items.map(({ text, hint }, index) => {
          const checkboxId = `${idPrefix}-check-${index}`;
          const labelId = `${checkboxId}-label`;
          const hintId = `${checkboxId}-hint`;

          return (
            <li className="flex items-start gap-3" key={text}>
              <Checkbox
                aria-describedby={hintId}
                aria-labelledby={labelId}
                checked={checked[index]}
                className="mt-0.5"
                id={checkboxId}
                onCheckedChange={(value) => setChecked(index, value)}
              />
              <div className="grid gap-1">
                <Label
                  className="cursor-pointer text-sm leading-snug font-normal"
                  htmlFor={checkboxId}
                  id={labelId}
                >
                  <RichText text={text} />
                </Label>
                <small className="text-xs text-muted-foreground" id={hintId}>
                  <RichText text={hint} />
                </small>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
