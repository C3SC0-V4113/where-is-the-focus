import { describe, expect, it } from 'vitest';

import { en, es } from '@/i18n/messages';
import { getShopItems } from '@/lib/focus/shop-items';
import { getSnippetCode, snippets } from '@/lib/focus/snippets';

import {
  ENGLISH_WORDS,
  SPANISH_CHARACTERS,
  SPANISH_WORDS,
  leafStrings,
  offenders,
  stripEnglishQuotes,
  stripMarkup,
} from '../support/language-detectors';

const spanishPatterns = [SPANISH_CHARACTERS, SPANISH_WORDS];

describe('language detectors', () => {
  it('flag Spanish copy, including short interface labels', () => {
    const spanish = [
      'Guardar cambios',
      'Ver código',
      'Foco visible',
      'Más: ',
      '¿Qué?',
      'Volver al contenido',
      'nombre@empresa.com',
    ];
    expect(offenders(spanish, spanishPatterns)).toEqual(spanish);
    expect(offenders(['Focus visible', 'Skip to content', 'Lab 3'], spanishPatterns)).toEqual([]);
  });

  it('flag English copy, including short interface labels', () => {
    const english = [
      'Save the changes',
      'Use your keyboard',
      'Click and hold',
      'Skip to content',
      'Copy',
      'Dark',
      'Lab 3',
      'Pass',
      'Theme',
    ];
    expect(offenders(english, [ENGLISH_WORDS])).toEqual(english);
    expect(offenders(['Saltar al contenido', 'Cumple', 'Laboratorio 3'], [ENGLISH_WORDS])).toEqual(
      []
    );
  });
});

describe('message copy', () => {
  // Exceptions, all narrow: inline code spans and [[Key]] markers are not prose, and the
  // Spanish copy quotes a few English source titles verbatim (see ENGLISH_QUOTES).
  it('has no Spanish in any English message', () => {
    const strings = leafStrings(en).map(stripMarkup);
    expect(strings.length).toBeGreaterThan(200);
    expect(offenders(strings, spanishPatterns)).toEqual([]);
  });

  it('has no English in any Spanish message', () => {
    const strings = leafStrings(es).map(stripMarkup).map(stripEnglishQuotes);
    expect(strings.length).toBeGreaterThan(200);
    expect(offenders(strings, [ENGLISH_WORDS])).toEqual([]);
  });

  it('has no Spanish in the English shop items', () => {
    const strings = getShopItems('en').flatMap(({ name, description }) => [name, description]);
    expect(strings).toHaveLength(20);
    expect(offenders(strings, spanishPatterns)).toEqual([]);
  });

  it('has no English in the Spanish shop items', () => {
    const strings = getShopItems('es').flatMap(({ name, description }) => [name, description]);
    expect(offenders(strings, [ENGLISH_WORDS])).toEqual([]);
  });

  // The Spanish snippets are code and are not checked for English. The English
  // output, comments and visible text included, must not keep Spanish.
  it('has no Spanish left in the translated English code snippets', () => {
    const lines = Object.values(snippets).flatMap((snippet) =>
      (['css', 'tw'] as const).flatMap((language) =>
        getSnippetCode(snippet, language, 'en').split('\n')
      )
    );
    expect(lines.length).toBeGreaterThan(100);
    expect(offenders(lines, spanishPatterns)).toEqual([]);
  });
});
