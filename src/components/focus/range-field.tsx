import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';

export function normalizeRangeValue(value: number | readonly number[], fallback: number) {
  return typeof value === 'number' ? value : (value[0] ?? fallback);
}

export function RangeField({
  id,
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="grid items-center gap-3 text-sm" data-lab-ring-range>
      <Label id={id}>{label}</Label>
      <Slider
        aria-labelledby={id}
        max={max}
        min={min}
        onValueChange={(next) => onChange(normalizeRangeValue(next, value))}
        step={step}
        value={[value]}
      />
      <output className="text-right font-mono text-xs">{value}px</output>
    </div>
  );
}
