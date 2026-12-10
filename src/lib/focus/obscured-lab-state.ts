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
      return { ...state, announcement: action.announcement };
  }
}
