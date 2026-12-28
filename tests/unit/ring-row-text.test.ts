import { describe, expect, it } from 'vitest';

import { es } from '@/i18n/messages';
import { formatRingRowText } from '@/lib/focus/ring-row-text';
import { protectCriteria } from '@/lib/protect-criteria';

import type { RingVerdictRow } from '@/lib/focus/ring-verdict';

const text = es.sections.ring.lab2;

describe('formatRingRowText', () => {
  it.each([
    [
      { kind: 'contrast', state: 'ok', minimum: 4.2, maximum: 4.2 },
      'Contraste: 4.2:1. 1.4.11 pide 3:1 frente al fondo.',
    ],
    [
      { kind: 'contrast', state: 'warn', minimum: 2.1, maximum: 4.2 },
      'Contraste: entre 2.1:1 y 4.2:1. Llega a 3:1 en unas zonas de la imagen y en otras no.',
    ],
    [
      { kind: 'contrast', state: 'bad', minimum: 2.1, maximum: 2.1 },
      'Contraste: 2.1:1. Por debajo del 3:1 que pide 1.4.11.',
    ],
    [
      { kind: 'width', state: 'ok', value: 3 },
      'Grosor: 3px. 2.4.13 pide al menos 2 px de perímetro.',
    ],
    [
      { kind: 'width', state: 'warn', value: 1 },
      'Grosor: 1px. Cumple 2.4.7, pero no la referencia de 2 px de 2.4.13 (AAA).',
    ],
    [
      { kind: 'style', state: 'ok', style: 'dashed' },
      'Discontinuo. Sobre un color plano se lee bien.',
    ],
    [
      { kind: 'style', state: 'warn', style: 'dotted' },
      'Punteado. Los huecos dejan ver la imagen y el contorno se fragmenta.',
    ],
  ] satisfies [RingVerdictRow, string][])('formats %o exactly', (row, expected) => {
    expect(formatRingRowText(row, text)).toBe(protectCriteria(expected));
  });
});
