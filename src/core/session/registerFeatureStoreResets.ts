import { registerStoreReset } from './resetRegistry';
import { useSelectionStore } from '@/core/store/selection.store';
import { useAiStore } from '@/features/ai/store/useAiStore';
import { useOcrStore } from '@/features/ocr/store/useOcrStore';
import { useErrorStore } from '@/core/store/error.store';
import { useImageViewerStore } from '@/core/store/imageViewer.store';
import { useCelebrationStore } from '@/core/store/celebration.store';

let registered = false;

export function registerFeatureStoreResets(): void {
  if (registered) return;
  registered = true;

  registerStoreReset(() => {
    useSelectionStore.getState().clearTempSelectedContacts();
    useSelectionStore.getState().setSelectedItems([]);
  });

  registerStoreReset(() => {
    useAiStore.getState().resetChat();
  });

  registerStoreReset(() => {
    useOcrStore.getState().clearScannedData();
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
