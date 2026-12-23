import { create } from 'zustand';

interface ImageViewerState {
  visible: boolean;
  images: string[];
  initialIndex: number;
  open: (images: string[], initialIndex?: number) => void;
  close: () => void;
}

export const useImageViewerStore = create<ImageViewerState>((set) => ({
  visible: false,
  images: [],
  initialIndex: 0,
  open: (images, initialIndex = 0) => set({ visible: true, images, initialIndex }),
  close: () => set({ visible: false, images: [], initialIndex: 0 }),
}));
