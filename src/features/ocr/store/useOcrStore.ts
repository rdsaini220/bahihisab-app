import { create } from 'zustand';

export interface ScannedData {
  amount: string | null;
  merchantName: string | null;
  date: string | null;
  upiRef: string | null;
  appSource: string | null;
  imageUri: string | null;
  type: 'CREDIT' | 'DEBIT' | 'UNKNOWN';
  notes: string | null;
}

interface OcrState {
  scannedData: ScannedData | null;
  setScannedData: (data: ScannedData) => void;
  clearScannedData: () => void;
}

export const useOcrStore = create<OcrState>((set) => ({
  scannedData: null,
  setScannedData: (data) => set({ scannedData: data }),
  clearScannedData: () => set({ scannedData: null }),
}));
