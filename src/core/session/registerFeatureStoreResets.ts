import { registerStoreReset } from './resetRegistry';
import { useShopStore } from '@/core/store/shop.store';
import { useCartStore } from '@/core/store/cart.store';
import { useOfflineQueueStore } from '@/core/store/offlineQueue.store';
import { useErrorStore } from '@/core/store/error.store';
import { useImageViewerStore } from '@/core/store/imageViewer.store';
import { useCelebrationStore } from '@/core/store/celebration.store';

let registered = false;

export function registerFeatureStoreResets(): void {
  if (registered) return;
  registered = true;

  registerStoreReset(() => {
    useShopStore.getState().reset();
  });

  registerStoreReset(() => {
    useCartStore.getState().clearCart();
  });

  registerStoreReset(() => {
    useOfflineQueueStore.getState().reset();
  });

  registerStoreReset(() => {
    useErrorStore.getState().clearError();
  });

  registerStoreReset(() => {
    useImageViewerStore.getState().close();
  });

  registerStoreReset(() => {
    useCelebrationStore.getState().resetCelebration();
  });
}
