import { create } from 'zustand';

interface CelebrationState {
  isActive: boolean;
  message?: string;
  triggerCelebration: (message?: string) => void;
  resetCelebration: () => void;
}

export const useCelebrationStore = create<CelebrationState>((set) => ({
  isActive: false,
  message: undefined,
  triggerCelebration: (message) => {
    set({ isActive: true, message });
  },
  resetCelebration: () => {
    set({ isActive: false, message: undefined });
  },
}));
