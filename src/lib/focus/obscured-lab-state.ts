import type { CoverageStatus } from './coverage';

export interface ObscuredAnnouncement {
  name: string;
  status: CoverageStatus;
}
export interface ObscuredLabState {
  announcement: ObscuredAnnouncement | null;
  fallbackUsed: boolean;
}
export type ObscuredLabAction =
  | { type: 'focus' }
  | { type: 'fallback-used' }
  | { type: 'announce'; announcement: ObscuredAnnouncement };
export const initialObscuredLabState: ObscuredLabState = {
  announcement: null,
  fallbackUsed: false,
};
export function obscuredLabReducer(
  state: ObscuredLabState,
  action: ObscuredLabAction
): ObscuredLabState {
  switch (action.type) {
    case 'focus':
      return { ...state, fallbackUsed: false };
    case 'fallback-used':
      return { ...state, fallbackUsed: true };
    case 'announce':
      // Same message: keep the state, so scrolling doesn't render or announce it again.
      if (
        state.announcement?.name === action.announcement.name &&
        state.announcement.status === action.announcement.status
      ) {
        return state;
      }
      return { ...state, announcement: action.announcement };
  }
}
