export type OklchColor = readonly [lightness: number, chroma: number, hue: number];

type FocusColor = string | OklchColor;

function channels(hex: string): [number, number, number] {
  const value = hex.replace(/^#/, '');
  const expanded = value.length === 3 ? [...value].map((part) => part + part).join('') : value;
  if (!/^[\da-f]{6}$/i.test(expanded)) throw new TypeError(`Invalid hex color: ${hex}`);
  return [0, 2, 4].map((index) => Number.parseInt(expanded.slice(index, index + 2), 16) / 255) as [
    number,
    number,
    number,
  ];
}

function linearOklchChannels([lightness, chroma, hue]: OklchColor) {
  const radians = (hue * Math.PI) / 180;
  const a = chroma * Math.cos(radians);
  const b = chroma * Math.sin(radians);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ] as const;
}

function srgbChannel(value: number) {
  const clamped = Math.min(1, Math.max(0, value));
  return clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * clamped ** (1 / 2.4) - 0.055;
}

export function oklchToSrgbHex(color: OklchColor, useShortForm = false): string {
  const hex = linearOklchChannels(color)
    .map((channel) =>
      Math.round(srgbChannel(channel) * 255)
        .toString(16)
        .padStart(2, '0')
    )
    .join('');
  if (useShortForm && [...hex].every((part, index) => index % 2 === 0 || part === hex[index - 1])) {
    return `#${hex[0]}${hex[2]}${hex[4]}`;
  }
  return `#${hex}`;
}

function linearize(value: number) {
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function colorChannels(color: FocusColor): [number, number, number] {
  if (typeof color === 'string') return channels(color);
  return linearOklchChannels(color).map(
    (channel) => Math.round(srgbChannel(channel) * 255) / 255
  ) as [number, number, number];
}

export function relativeLuminance(color: FocusColor): number {
  const [red, green, blue] = colorChannels(color).map(linearize);
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
}

export function contrastRatio(first: FocusColor, second: FocusColor): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
