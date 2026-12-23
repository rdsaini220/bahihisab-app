import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { APP_CONSTANTS } from '@/core/constants/app.constants';

interface UIState {
  isLoading: boolean;
  setLoading: (loading: boolean) => void;
  isTabBarHidden: boolean;
  setTabBarHidden: (hidden: boolean) => void;
  isBalanceHidden: boolean;
  setBalanceHidden: (hidden: boolean) => void;
  toggleBalanceHidden: () => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      isLoading: false,
      setLoading: (isLoading) => set({ isLoading }),
      isTabBarHidden: false,
      setTabBarHidden: (isTabBarHidden) => set({ isTabBarHidden }),
      isBalanceHidden: false,
      setBalanceHidden: (isBalanceHidden) => set({ isBalanceHidden }),
      toggleBalanceHidden: () => set((state) => ({ isBalanceHidden: !state.isBalanceHidden })),
    }),
    {
      name: APP_CONSTANTS.STORAGE_KEYS.UI_STORAGE,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        isBalanceHidden: state.isBalanceHidden,
      }),
    }
  )
);
