import { useCallback } from 'react';
import { create } from 'zustand';

export type AppDialogType = 'success' | 'error' | 'confirm';

export type AppDialogOptions = {
  type: AppDialogType;
  title: string;
  description?: string;
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void | Promise<void>;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

export type AppDialogState = AppDialogOptions & {
  isOpen: boolean;
  isSubmitting: boolean;
};

const initialState: AppDialogState = {
  isOpen: false,
  isSubmitting: false,
  type: 'confirm',
  title: '',
  description: undefined,
  onConfirm: undefined,
  onCancel: undefined,
  confirmLabel: undefined,
  cancelLabel: undefined,
  destructive: false,
};

interface AppDialogStore {
  state: AppDialogState;
  show: (opts: AppDialogOptions) => void;
  hide: () => void;
  setSubmitting: (isSubmitting: boolean) => void;
}

export const useAppDialogStore = create<AppDialogStore>((set) => ({
  state: initialState,
  show: (opts) => set({ state: { ...initialState, ...opts, isOpen: true } }),
  hide: () => set({ state: initialState }),
  setSubmitting: (isSubmitting) => set((store) => ({ state: { ...store.state, isSubmitting } })),
}));

// Exportable hook wrapper similar to Next.js
export function useAppDialog() {
  const store = useAppDialogStore();
  const show = store.show;

  const success = useCallback(
    (opts: Omit<AppDialogOptions, 'type'>) => {
      show({ ...opts, type: 'success' });
    },
    [show]
  );

  const error = useCallback(
    (opts: Omit<AppDialogOptions, 'type'>) => {
      show({ ...opts, type: 'error', destructive: true });
    },
    [show]
  );

  const confirm = useCallback(
    (opts: Omit<AppDialogOptions, 'type'>) => {
      show({
        ...opts,
        type: 'confirm',
        confirmLabel: opts.confirmLabel ?? 'Confirm',
        cancelLabel: opts.cancelLabel ?? 'Cancel',
      });
    },
    [show]
  );

  return {
    state: store.state,
    hide: store.hide,
    success,
    error,
    confirm,
  };
}
