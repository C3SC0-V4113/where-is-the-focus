/**
 * Detectors for text in the wrong language. Shared by the Vitest copy test
 * (every message string) and the Playwright i18n-copy spec (the rendered DOM).
 */

export const SPANISH_CHARACTERS = /[ñ¿¡áéíóú«»]/i;

// Spanish words that never appear in the English copy.
const SPANISH_WORD_LIST = [
  ...['el', 'la', 'los', 'las', 'de', 'del', 'al', 'con', 'para', 'que', 'una', 'por', 'sin'],
  ...['tu', 'tus', 'cuando', 'donde', 'como', 'ahora', 'sobre', 'entre', 'hasta', 'desde'],
  ...['también', 'solo', 'todo', 'todos', 'foco', 'anillo', 'teclado', 'ratón', 'pestañas'],
  ...['laboratorio', 'cumple', 'guardar', 'cancelar', 'eliminar', 'aceptar', 'copiar'],
  ...['copiado', 'volver', 'contenido', 'saltar', 'siguiente', 'ejemplo', 'ejemplos', 'claro'],
  ...['oscuro', 'tema', 'idioma', 'nombre', 'empresa', 'correo', 'botón', 'página'],
  ...['indicador', 'fondo', 'cambios', 'descargar', 'informe', 'carrito', 'tienda'],
  ...['productos', 'precios', 'ayuda', 'inicio', 'preguntas', 'frecuentes', 'lista'],
  ...['comprobación', 'progreso', 'referencias', 'mochila', 'botella', 'chaqueta', 'zapatillas'],
  ...['gorro', 'linterna', 'calcetines', 'saco', 'bastones', 'funda', 'impermeable', 'suela'],
];
export const SPANISH_WORDS = new RegExp(`\\b(${SPANISH_WORD_LIST.join('|')})\\b`, 'i');

// English words that never appear in the Spanish copy. "focus", "ring" and "hover" are
// left out on purpose: they are legitimate CSS terms in the Spanish prose.
const ENGLISH_WORD_LIST = [
  ...['the', 'and', 'with', 'your', 'you', 'this', 'that', 'from', 'are', 'is', 'to', 'of'],
  ...['for', 'keyboard', 'mouse', 'click', 'button', 'shipping', 'save', 'cancel', 'delete'],
  ...['example', 'examples', 'skip', 'back', 'content', 'contents', 'copy', 'copied', 'theme'],
  ...['light', 'dark', 'language', 'checklist', 'lab', 'pass', 'fail', 'partial', 'view'],
  ...['code', 'more', 'accept', 'open', 'close', 'show', 'hide', 'move', 'shop', 'cart'],
  ...['brand', 'photo', 'description', 'dimensions', 'reviews', 'products', 'pricing', 'help'],
  ...['email', 'download', 'report', 'name', 'company', 'home', 'width', 'offset', 'style'],
];
export const ENGLISH_WORDS = new RegExp(`\\b(${ENGLISH_WORD_LIST.join('|')})\\b`, 'i');

// English text that is legitimate inside the Spanish page: titles of English-language
// sources quoted verbatim and names of browser tools and install tools.
export const ENGLISH_QUOTES = [
  'A guide to designing accessible, WCAG-conformant focus indicators',
  'Clear focus',
  'Web Interface Guidelines',
  'Emulate CSS media feature forced-colors',
  'Understanding',
  // Product names of the install block.
  'Claude Code',
  'skills CLI',
];

export function stripEnglishQuotes(text: string) {
  return ENGLISH_QUOTES.reduce((clean, quote) => clean.split(quote).join(''), text);
}

/** Removes inline code spans and [[Key]] markers, which are not prose. */
export function stripMarkup(text: string) {
  return text.replace(/`[^`]*`/g, '').replace(/\[\[[^\]]*\]\]/g, '');
}

export function offenders(strings: readonly string[], patterns: readonly RegExp[]) {
  return strings.filter((text) => patterns.some((pattern) => pattern.test(text)));
}

/** Every string leaf of a message tree, in order. */
export function leafStrings(value: unknown): string[] {
  if (typeof value === 'string') {
    return [value];
  }
  if (Array.isArray(value)) {
    return value.flatMap(leafStrings);
  }
  if (typeof value === 'object' && value !== null) {
    return Object.values(value).flatMap(leafStrings);
  }
  return [];
}
