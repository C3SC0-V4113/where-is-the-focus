import { useSyncExternalStore } from 'react';

import {
  CHECKLIST_SIZE,
  getChecklist,
  getServerChecklist,
  setChecklistItem,
  subscribeToChecklist,
} from '@/lib/focus/checklist-store';

export function useChecklist() {
  const checked = useSyncExternalStore(subscribeToChecklist, getChecklist, getServerChecklist);
  const count = checked.filter(Boolean).length;

  return { checked, count, total: CHECKLIST_SIZE, setChecked: setChecklistItem };
}
