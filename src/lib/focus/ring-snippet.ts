import { oklchToSrgbHex } from '@/lib/focus/contrast';
import { ringColors, ringPalette, type RingColor, type RingStyle } from '@/lib/focus/ring-verdict';

import type { CodeSnippet } from '@/lib/focus/snippets';

export interface RingSnippetInput {
  color: RingColor;
  style: RingStyle;
  width: number;
  offset: number;
}

export function getRingSnippet(input: RingSnippetInput): CodeSnippet {
  if (input.style === 'double') {
    const paper = oklchToSrgbHex(ringPalette.specimen.paper, true);
    const ink = oklchToSrgbHex(ringPalette.specimen.ink);
    return {
      css: `.btn:focus-visible {\n  outline: 2px solid transparent; /* alto contraste */\n  box-shadow: 0 0 0 ${input.offset}px ${paper},\n              0 0 0 ${input.offset + input.width}px ${ink};\n}`,
      tw: `<button class="focus-visible:outline-hidden\n  focus-visible:shadow-[0_0_0_${input.offset}px_${paper},0_0_0_${input.offset + input.width}px_${ink}]">\n  Guardar cambios\n</button>`,
    };
  }
  const color = oklchToSrgbHex(ringColors[input.color]);
  return {
    css: `.btn:focus-visible {\n  outline: ${input.width}px ${input.style} ${color};\n  outline-offset: ${input.offset}px;\n}`,
    tw: `<button class="focus-visible:outline-${input.width}\n  ${input.style === 'solid' ? 'focus-visible:outline-solid' : `focus-visible:outline-${input.style}`}\n  focus-visible:outline-offset-${input.offset}\n  focus-visible:outline-[${color}]">\n  Guardar cambios\n</button>`,
  };
}
