import { contrastRatio, type OklchColor } from './contrast';

export type RingStyle = 'solid' | 'dashed' | 'dotted' | 'double';
export type RingBackground = 'light' | 'dark' | 'brand' | 'photo';
export type RingColor = 'blue' | 'ink' | 'white' | 'pastel';

export const ringPalette = {
  specimen: {
    ink: [0.191251, 0, 0],
    paper: [1, 0, 0],
  },
  backgrounds: {
    light: [0.956802, 0.014873, 277.8507],
    dark: [0.212015, 0.03778, 275.869],
    brand: [0.44025, 0.24824, 267.0936],
    photo: [
      [0.331755, 0.135717, 270.4276],
      [0.474342, 0.130912, 288.5995],
      [0.765334, 0.104696, 63.3089],
      [0.945891, 0.027366, 83.5369],
    ],
  },
  ring: {
    blue: [0.44025, 0.24824, 267.0936],
    ink: [0.191251, 0, 0],
    white: [1, 0, 0],
    pastel: [0.774572, 0.11476, 274.136],
  },
} as const satisfies {
  specimen: Record<'ink' | 'paper', OklchColor>;
  backgrounds: Record<'light' | 'dark' | 'brand', OklchColor> & {
    photo: readonly OklchColor[];
  };
  ring: Record<RingColor, OklchColor>;
};

export const ringColors: Record<RingColor, OklchColor> = {
  blue: ringPalette.ring.blue,
  ink: ringPalette.ring.ink,
  white: ringPalette.ring.white,
  pastel: ringPalette.ring.pastel,
};

export type RingVerdictRow =
  | { kind: 'contrast'; state: 'ok' | 'warn' | 'bad'; minimum: number; maximum: number }
  | { kind: 'width'; state: 'ok' | 'warn'; value: number }
  | { kind: 'style'; state: 'ok' | 'warn'; style: 'dashed' | 'dotted' };

export interface RingVerdictInput {
  color: RingColor;
  background: RingBackground;
  style: RingStyle;
  width: number;
}

export function getRingVerdict(input: RingVerdictInput): RingVerdictRow[] {
  const ringColorsToCheck =
    input.style === 'double'
      ? [ringPalette.specimen.paper, ringPalette.specimen.ink]
      : [ringColors[input.color]];
  const backgrounds =
    input.background === 'photo'
      ? ringPalette.backgrounds.photo
      : [ringPalette.backgrounds[input.background]];
  const ratios = backgrounds.map((background) =>
    Math.max(...ringColorsToCheck.map((color) => contrastRatio(color, background)))
  );
  const minimum = Math.min(...ratios);
  const maximum = Math.max(...ratios);
  const rows: RingVerdictRow[] = [
    {
      kind: 'contrast',
      state: minimum >= 3 ? 'ok' : maximum >= 3 ? 'warn' : 'bad',
      minimum,
      maximum,
    },
    { kind: 'width', state: input.width >= 2 ? 'ok' : 'warn', value: input.width },
  ];
  if (input.style === 'dashed' || input.style === 'dotted') {
    rows.push({
      kind: 'style',
      state: input.background === 'photo' ? 'warn' : 'ok',
      style: input.style,
    });
  }
  return rows;
}
