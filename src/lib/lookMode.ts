import { useSyncExternalStore } from 'react';

// Deutscher Kommentar: Umschalter zwischen neuer Optik und klassischer Optik (Original), nur lokal im Browser gespeichert
export type LookMode = 'new' | 'classic';
const KEY = 'drazbenik_look';
const listeners = new Set<() => void>();

export const getLookMode = (): LookMode => {
  try {
    return localStorage.getItem(KEY) === 'classic' ? 'classic' : 'new';
  } catch {
    return 'new';
  }
};

export const setLookMode = (mode: LookMode) => {
  try { localStorage.setItem(KEY, mode); } catch { /* ignorieren */ }
  listeners.forEach((l) => l());
};

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
};

export const useLookMode = (): LookMode => useSyncExternalStore(subscribe, getLookMode, () => 'new' as LookMode);
export const useIsModern = (): boolean => useLookMode() === 'new';
