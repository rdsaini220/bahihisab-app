import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { APP_CONSTANTS } from '@/core/constants/app.constants';

export type QueuedMutationStatus = 'pending' | 'syncing' | 'conflict' | 'error';

export interface QueuedInvoiceMutation {
  clientSyncId: string;
  shopId: string;
  payload: Record<string, unknown>;
  status: QueuedMutationStatus;
  retryCount: number;
  lastError?: string | null;
  createdAt: string;
}

interface OfflineQueueState {
  invoices: QueuedInvoiceMutation[];
  isSyncing: boolean;
  lastSyncedAt: string | null;

  enqueueInvoice: (shopId: string, clientSyncId: string, payload: Record<string, unknown>) => void;
  markInvoiceStatus: (clientSyncId: string, status: QueuedMutationStatus, error?: string | null) => void;
  removeInvoice: (clientSyncId: string) => void;
  removeByShop: (shopId: string) => void;
  setSyncing: (syncing: boolean) => void;
  setLastSyncedAt: (iso: string) => void;
  getPendingCount: (shopId?: string) => number;
  reset: () => void;
}

export const useOfflineQueueStore = create<OfflineQueueState>()(
  persist(
    (set, get) => ({
      invoices: [],
      isSyncing: false,
      lastSyncedAt: null,

      enqueueInvoice: (shopId, clientSyncId, payload) => {
        set((state) => {
          if (state.invoices.some((it) => it.clientSyncId === clientSyncId)) {
            return state;
          }
          return {
            invoices: [
              ...state.invoices,
              {
                clientSyncId,
                shopId,
                payload,
                status: 'pending',
                retryCount: 0,
                lastError: null,
                createdAt: new Date().toISOString(),
              },
            ],
          };
        });
      },

      markInvoiceStatus: (clientSyncId, status, error = null) => {
        set((state) => ({
          invoices: state.invoices.map((it) =>
            it.clientSyncId === clientSyncId
              ? {
                  ...it,
                  status,
                  retryCount: status === 'error' ? it.retryCount + 1 : it.retryCount,
                  lastError: error,
                }
              : it
          ),
        }));
      },

      removeInvoice: (clientSyncId) => {
        set((state) => ({
          invoices: state.invoices.filter((it) => it.clientSyncId !== clientSyncId),
        }));
      },

      removeByShop: (shopId) => {
        set((state) => ({
          invoices: state.invoices.filter((it) => it.shopId !== shopId),
        }));
      },

      setSyncing: (isSyncing) => set({ isSyncing }),

      setLastSyncedAt: (lastSyncedAt) => set({ lastSyncedAt }),

      getPendingCount: (shopId) => {
        const list = get().invoices;
        return list.filter(
          (it) =>
            (!shopId || it.shopId === shopId) &&
            (it.status === 'pending' || it.status === 'error')
        ).length;
      },

      reset: () => set({ invoices: [], isSyncing: false, lastSyncedAt: null }),
    }),
    {
      name: APP_CONSTANTS.STORAGE_KEYS.OFFLINE_QUEUE_STORAGE,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        invoices: state.invoices,
        lastSyncedAt: state.lastSyncedAt,
      }),
    }
  )
);
