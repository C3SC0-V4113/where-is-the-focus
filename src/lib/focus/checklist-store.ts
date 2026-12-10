export const CHECKLIST_SIZE = 8;

const STORAGE_KEY = 'foco-check';
const CHANGE_EVENT = 'foco-check-change';
const unchecked: readonly boolean[] = Object.freeze(
  Array.from({ length: CHECKLIST_SIZE }, () => false)
);
let current: readonly boolean[] | null = null;

/**
 * Parses the stored value. The format is the one the design artifact wrote: a JSON
 * array of 8 booleans. Anything else (missing, corrupt JSON, not an array, a different
 * length) is discarded and the list starts unchecked; inside a valid array only a real
 * `true` counts as checked.
 */
export function parseChecklist(raw: string | null): readonly boolean[] {
  if (raw === null) return unchecked;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value) || value.length !== CHECKLIST_SIZE) return unchecked;
    return value.map((item) => item === true);
  } catch {
    return unchecked;
  }
}

function sameList(a: readonly boolean[], b: readonly boolean[]) {
  return a.every((item, index) => item === b[index]);
}

function readStoredChecklist(): readonly boolean[] {
  try {
    return parseChecklist(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return unchecked;
  }
}

export function getChecklist(): readonly boolean[] {
  current ??= typeof window === 'undefined' ? unchecked : readStoredChecklist();
  return current;
}

export function getServerChecklist(): readonly boolean[] {
  return unchecked;
}

export function subscribeToChecklist(onChange: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    const next = parseChecklist(event.newValue);
    if (sameList(getChecklist(), next)) return;
    current = next;
    // Every subscriber hears about it, not only the one whose listener ran first.
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  };

  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', handleStorage);
  };
}

export function setChecklistItem(index: number, checked: boolean): void {
  const previous = getChecklist();
  if (!Number.isInteger(index) || index < 0 || index >= CHECKLIST_SIZE) return;
  if (previous[index] === checked) return;

  current = previous.map((item, itemIndex) => (itemIndex === index ? checked : item));
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Storage can be unavailable; the in-memory list still works.
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}
