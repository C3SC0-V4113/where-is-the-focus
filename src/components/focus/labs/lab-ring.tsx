'use client';

import { memo, useId, useLayoutEffect, useMemo, useRef } from 'react';

import { CodeExample } from '@/components/common/code-example';
import { ComplianceBadge } from '@/components/common/compliance-badge';
import { RichText } from '@/components/common/rich-text';
import { RangeField } from '@/components/focus/range-field';
import { useRingLab } from '@/components/focus/use-ring-lab';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { en, es, type Locale } from '@/i18n/messages';
import { RING_RANGES } from '@/lib/focus/ring-lab-state';
import { formatRingRowText } from '@/lib/focus/ring-row-text';
import { getRingSnippet } from '@/lib/focus/ring-snippet';
import {
  getRingVerdict,
  type RingBackground,
  type RingColor,
  type RingStyle,
} from '@/lib/focus/ring-verdict';
import { getSnippetCode } from '@/lib/focus/snippets';

const styleValues: RingStyle[] = ['solid', 'dashed', 'dotted', 'double'];
const colorValues: RingColor[] = ['blue', 'ink', 'white', 'pastel'];
const backgroundValues: RingBackground[] = ['light', 'dark', 'brand', 'photo'];

function isChoice<T extends string>(values: readonly T[], value: string): value is T {
  return values.some((option) => option === value);
}

function ChoiceGroup<T extends string>({
  title,
  values,
  labels,
  value,
  disabled = false,
  onChange,
}: {
  title: string;
  values: readonly T[];
  labels: readonly string[];
  value: T;
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <fieldset className="grid min-w-0 gap-2 border-0 p-0">
      <legend
        className="font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase"
        id={`${id}-legend`}
      >
        {title}
      </legend>
      <RadioGroup
        aria-labelledby={`${id}-legend`}
        className="flex flex-wrap gap-2"
        defaultValue={value}
        disabled={disabled}
        onValueChange={(next) => {
          if (next && isChoice(values, next)) onChange(next);
        }}
      >
        {values.map((option, index) => {
          const optionId = `${id}-${option}`;
          return (
            <div className="flex items-center gap-1.5" key={option}>
              <RadioGroupItem aria-labelledby={`${optionId}-label`} id={optionId} value={option} />
              <Label className="cursor-pointer text-sm" htmlFor={optionId} id={`${optionId}-label`}>
                {labels[index]}
              </Label>
            </div>
          );
        })}
      </RadioGroup>
    </fieldset>
  );
}

const RingStage = memo(function RingStage({
  save,
  preview,
  background,
  ringStyle,
  color,
  width,
  offset,
}: {
  save: string;
  preview: string;
  background: RingBackground;
  ringStyle: RingStyle;
  color: RingColor;
  width: number;
  offset: number;
}) {
  const stageRef = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.style.setProperty('--lab-ring-width', `${width}px`);
    stage.style.setProperty('--lab-ring-offset', `${offset}px`);
  }, [offset, width]);
  return (
    <div
      className="grid min-h-64 place-items-center gap-4 p-8"
      data-bg={background}
      data-lab-ring-stage
    >
      <Button
        className="h-auto rounded-lg border-0 bg-lab-specimen-light px-6 py-3.5 text-base font-semibold text-lab-specimen-dark hover:bg-lab-specimen-light in-data-[bg=light]:bg-lab-specimen-dark in-data-[bg=light]:text-lab-specimen-light in-data-[bg=light]:hover:bg-lab-specimen-dark"
        data-lab-ring-specimen
        data-ring-style={ringStyle}
        data-ring-color={color}
        ref={stageRef}
        type="button"
      >
        {save}
      </Button>
      <span className="rounded-sm px-2 py-1 font-mono text-xs" data-lab-ring-note>
        {preview}
      </span>
    </div>
  );
});

const RingVerdict = memo(function RingVerdict({
  rows,
  locale,
}: {
  rows: ReturnType<typeof getRingVerdict>;
  locale: Locale;
}) {
  const text = (locale === 'en' ? en : es).sections.ring.lab2;
  const states = ['ok', 'warn', 'bad'] as const;
  return (
    <div
      aria-live="polite"
      className="grid gap-2 border-t border-dashed border-border pt-4"
      data-lab-verdict
    >
      {rows.map((row) => (
        <div className="flex flex-wrap items-baseline gap-2 text-sm leading-relaxed" key={row.kind}>
          <ComplianceBadge state={row.state}>
            {text.state[states.indexOf(row.state)]}
          </ComplianceBadge>
          <span>{formatRingRowText(row, text)}</span>
        </div>
      ))}
    </div>
  );
});

export function LabRing({ locale }: { locale: Locale }) {
  const text = (locale === 'en' ? en : es).sections.ring.lab2;
  const { state, colorsDisabled, setStyle, setColor, setBackground, setWidth, setOffset } =
    useRingLab();
  const { style, color, background, width, offset } = state;
  const rows = useMemo(
    () => getRingVerdict({ style, color, background, width }),
    [background, color, style, width]
  );
  const snippet = useMemo(
    () => getRingSnippet({ color, style, width, offset }),
    [color, offset, style, width]
  );
  const labels = (locale === 'en' ? en : es).codeExample;
  const code = (language: 'css' | 'tw') => getSnippetCode(snippet, language, locale);
  return (
    <div className="grid gap-5">
      <div className="grid overflow-hidden rounded-sm border border-border bg-background md:grid-cols-2">
        <RingStage
          background={background}
          color={color}
          offset={offset}
          preview={text.preview}
          save={text.save}
          ringStyle={style}
          width={width}
        />
        <div className="grid content-start gap-4 p-5">
          <ChoiceGroup
            labels={text.styles}
            onChange={setStyle}
            title={text.style}
            value={style}
            values={styleValues}
          />
          <ChoiceGroup
            disabled={colorsDisabled}
            labels={text.colors}
            onChange={setColor}
            title={text.color}
            value={color}
            values={colorValues}
          />
          <ChoiceGroup
            labels={text.backgrounds}
            onChange={setBackground}
            title={text.background}
            value={background}
            values={backgroundValues}
          />
          <RangeField
            id="lab-ring-width-label"
            label={text.width}
            max={RING_RANGES.width.max}
            min={RING_RANGES.width.min}
            onChange={setWidth}
            step={RING_RANGES.width.step}
            value={width}
          />
          <RangeField
            id="lab-ring-offset-label"
            label={text.offset}
            max={RING_RANGES.offset.max}
            min={RING_RANGES.offset.min}
            onChange={setOffset}
            step={RING_RANGES.offset.step}
            value={offset}
          />
          <RingVerdict locale={locale} rows={rows} />
        </div>
      </div>
      <CodeExample css={code('css')} labels={labels} tailwind={code('tw')} />
      <p className="m-0 text-sm leading-relaxed text-muted-foreground">
        <RichText text={text.note} />
      </p>
    </div>
  );
}
