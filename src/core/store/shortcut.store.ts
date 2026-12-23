import { create } from 'zustand';

interface ShortcutStoreState {
  pendingAction: string | null;
  setPendingAction: (action: string | null) => void;
  consumePendingAction: () => string | null;
}

/**
 * Holds a launcher shortcut action when the user taps a home-screen shortcut
 * before authentication / onboarding finishes, so ProtectedLayout can resume it.
 */
export const useShortcutStore = create<ShortcutStoreState>((set, get) => ({
  pendingAction: null,
  setPendingAction: (action) => set({ pendingAction: action }),
  consumePendingAction: () => {
    const current = get().pendingAction;
    if (current) {
      set({ pendingAction: null });
    }
    return current;
  },
}));
