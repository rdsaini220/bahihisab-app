import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { processImageForOCR } from '../services/ocrService';
import { useOcrStore } from '../store/useOcrStore';
import { logger } from '@/core/lib/logger';
import { routes } from '@/core/navigation/routes';

export const useOcrScanner = () => {
  const router = useRouter();
  const setScannedData = useOcrStore((state) => state.setScannedData);

  const scanReceipt = async () => {
    try {
      const response = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: false,
        quality: 0.8,
      });

      if (!response.canceled && response.assets[0].uri) {
        const uri = response.assets[0].uri;
        
        const parsedData = await processImageForOCR(uri);
        
        if (parsedData) {
          setScannedData({
            ...parsedData,
            imageUri: uri,
          });
        } else {
          setScannedData({
            amount: null,
            merchantName: null,
            date: null,
            upiRef: null,
            appSource: null,
            imageUri: uri,
            type: 'UNKNOWN',
            notes: null,
          });
        }
        router.push(routes.transaction.add({ source: 'OCR_PARSER' }));
      }
    } catch (error) {
      logger.error('Image picker error:', error);
      router.push(routes.transaction.add({ source: 'OCR_PARSER' }));
    }
  };

  return { scanReceipt };
};
