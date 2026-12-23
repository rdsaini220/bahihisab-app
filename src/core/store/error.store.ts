import { create } from 'zustand';

interface ErrorState {
  hasError: boolean;
  title: string | null;
  message: string | null;
  showError: (title: string, message: string) => void;
  clearError: () => void;
}

export const useErrorStore = create<ErrorState>((set) => ({
  hasError: false,
  title: null,
  message: null,
  showError: (title, message) => set({ hasError: true, title, message }),
  clearError: () => set({ hasError: false, title: null, message: null }),
}));
