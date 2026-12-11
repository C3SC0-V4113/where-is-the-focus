import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type * as ChecklistStore from '../../src/lib/focus/checklist-store';

type Store = typeof ChecklistStore;

const KEY = 'foco-check';
const none = Array.from({ length: 8 }, () => false);

async function loadStore(): Promise<Store> {
  vi.resetModules();
  return import('../../src/lib/focus/checklist-store');
}

describe('checklist store', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('serves an unchecked list on the server', async () => {
    const store = await loadStore();

    expect(store.getServerChecklist()).toEqual(none);
    expect(store.getServerChecklist()).toBe(store.getServerChecklist());
  });

  it('starts unchecked when nothing is stored', async () => {
    const store = await loadStore();

    expect(store.getChecklist()).toEqual(none);
  });

  it('reads the artifact format: a JSON array of 8 booleans', async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify([true, false, true, false, false, false, false, true])
    );
    const store = await loadStore();

    expect(store.getChecklist()).toEqual([true, false, true, false, false, false, false, true]);
  });

  it.each([
    ['corrupt JSON', '{not json'],
    ['a non-array value', '{"0":true}'],
    ['an empty array', '[]'],
    ['a shorter array', '[true,true]'],
    ['a longer array', JSON.stringify(Array.from({ length: 9 }, () => true))],
  ])('falls back to all unchecked for %s', async (_name, raw) => {
    localStorage.setItem(KEY, raw);
    const store = await loadStore();

    expect(store.getChecklist()).toEqual(none);
  });

  it('only treats real booleans as checked', async () => {
    localStorage.setItem(KEY, JSON.stringify([1, 'true', null, {}, true, 0, false, true]));
    const store = await loadStore();

    expect(store.getChecklist()).toEqual([false, false, false, false, true, false, false, true]);
  });

  it('keeps working in memory when storage throws', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const store = await loadStore();

    expect(store.getChecklist()).toEqual(none);
    store.setChecklistItem(2, true);
    expect(store.getChecklist()[2]).toBe(true);
  });

  it('writes the whole list to foco-check and notifies subscribers', async () => {
    const store = await loadStore();
    const onChange = vi.fn();
    const unsubscribe = store.subscribeToChecklist(onChange);

    store.setChecklistItem(1, true);

    expect(JSON.parse(localStorage.getItem(KEY) ?? 'null')).toEqual([
      false,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(onChange).toHaveBeenCalledTimes(1);
    unsubscribe();
    store.setChecklistItem(1, false);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('returns the same snapshot until something changes', async () => {
    const store = await loadStore();
    const first = store.getChecklist();

    expect(store.getChecklist()).toBe(first);
    store.setChecklistItem(0, false);
    expect(store.getChecklist()).toBe(first);
    store.setChecklistItem(0, true);
    expect(store.getChecklist()).not.toBe(first);
    expect(first).toEqual(none);
  });

  it('ignores out-of-range indexes', async () => {
    const store = await loadStore();
    const first = store.getChecklist();

    store.setChecklistItem(8, true);
    store.setChecklistItem(-1, true);

    expect(store.getChecklist()).toBe(first);
  });

  it('syncs from the storage event of another tab', async () => {
    const store = await loadStore();
    const onChange = vi.fn();
    const unsubscribe = store.subscribeToChecklist(onChange);
    const next = [true, true, false, false, false, false, false, false];

    window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: JSON.stringify(next) }));

    expect(store.getChecklist()).toEqual(next);
    expect(onChange).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new StorageEvent('storage', { key: 'other', newValue: '[]' }));
    expect(onChange).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new StorageEvent('storage', { key: null, newValue: null }));
    expect(store.getChecklist()).toEqual(none);
    unsubscribe();
  });

  it('notifies every subscriber once for a single storage event', async () => {
    const store = await loadStore();
    const first = vi.fn();
    const second = vi.fn();
    const unsubscribeFirst = store.subscribeToChecklist(first);
    const unsubscribeSecond = store.subscribeToChecklist(second);
    const next = [false, false, true, false, false, false, false, false];

    window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: JSON.stringify(next) }));

    expect(store.getChecklist()).toEqual(next);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    unsubscribeFirst();
    unsubscribeSecond();
  });

  it('keeps the snapshot and stays silent when a storage event carries the same list', async () => {
    const store = await loadStore();
    store.setChecklistItem(3, true);
    const snapshot = store.getChecklist();
    const onChange = vi.fn();
    const unsubscribe = store.subscribeToChecklist(onChange);

    window.dispatchEvent(
      new StorageEvent('storage', { key: KEY, newValue: localStorage.getItem(KEY) })
    );

    expect(store.getChecklist()).toBe(snapshot);
    expect(onChange).not.toHaveBeenCalled();
    unsubscribe();
  });
});
