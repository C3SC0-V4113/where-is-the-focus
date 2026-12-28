// Code between backticks and URLs match first, so they stay exactly as written.
const CODE_URL_OR_CRITERION = /`[^`]*`|https?:\/\/\S+|\b([1-4])\.(\d)\.(\d{1,2})\b/g;
const WORD_JOINER = '\u2060';

type Copy = string | number | boolean | readonly Copy[] | { readonly [key: string]: Copy };

/**
 * Spanish voices read "1.4.11" as a date, "1 de abril de 2011". A word joiner after each dot stops
 * that. It is invisible, and unlike a zero-width space it does not let the number break across lines.
 * Takes a string or a structure of strings meant for display. Don't look anything up with the result.
 */
export function protectCriteria(value: string): string;
export function protectCriteria<T extends Copy>(value: T): T;
export function protectCriteria(value: Copy): Copy {
  if (typeof value === 'string') {
    return value.replace(CODE_URL_OR_CRITERION, (match, principle, guideline, criterion) =>
      principle === undefined ? match : [principle, guideline, criterion].join(`.${WORD_JOINER}`)
    );
  }
  if (Array.isArray(value)) return value.map((item: Copy) => protectCriteria<Copy>(item));
  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, protectCriteria<Copy>(item)])
    );
  }
  return value;
}
