import { describe, expect, it } from 'vitest';

import { en, es } from '@/i18n/messages';
import { protectCriteria } from '@/lib/protect-criteria';

const plainCriterion = /\b[1-4]\.\d\.\d{1,2}\b/;

describe('protectCriteria', () => {
  it('joins the parts of a criterion number without visible changes', () => {
    const text = protectCriteria('Contraste: 7.5:1. 1.4.11 pide 3:1.');

    expect(text).toBe('Contraste: 7.5:1. 1.\u20604.\u206011 pide 3:1.');
    expect(text.replaceAll('\u2060', '')).toBe('Contraste: 7.5:1. 1.4.11 pide 3:1.');
  });

  it('leaves other numbers alone', () => {
    const text = 'WCAG 2.2, 2.6:1, 10.4.11, oklch(0.708 0 0)';

    expect(protectCriteria(text)).toBe(text);
  });

  it('leaves code and URLs exactly as written', () => {
    const text = '`v1.4.11 1.4.11` https://example.com/2.4.7/x';

    expect(protectCriteria(text)).toBe(text);
    expect(protectCriteria(`${text} 2.4.7`)).toBe(`${text} 2.\u20604.\u20607`);
  });

  it('walks nested copy and keeps its shape', () => {
    expect(protectCriteria({ a: ['2.4.7', { b: 'x' }], n: 3 })).toEqual({
      a: ['2.\u20604.\u20607', { b: 'x' }],
      n: 3,
    });
  });

  it.each([
    ['es', es],
    ['en', en],
  ])('covers every criterion number in the %s copy', (_locale, messages) => {
    const copy = JSON.stringify(messages);

    expect(copy).toContain('1.\u20604.\u206011');
    expect(copy).not.toMatch(plainCriterion);
  });
});
