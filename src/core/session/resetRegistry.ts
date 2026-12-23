import { logger } from '@/core/lib/logger';

type StoreResetFn = () => void;

const resets = new Set<StoreResetFn>();

/** Register a feature/core store reset. Returns unregister function. */
export function registerStoreReset(fn: StoreResetFn): () => void {
  resets.add(fn);
  return () => {
    resets.delete(fn);
  };
}

/** Run every registered reset (logout / delete-account). */
export function resetRegisteredStores(): void {
  for (const reset of resets) {
    try {
      reset();
    } catch (error) {
      logger.warn('[session] store reset failed', error);
    }
  }
}
