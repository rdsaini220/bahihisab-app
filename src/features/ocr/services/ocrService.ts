import TextRecognition from '@react-native-ml-kit/text-recognition';
import { parsePaymentScreenshot, ParsedReceipt } from '../helpers/receiptParser';
import { optimizeImageForOcr } from '../helpers/imageOptimizer';
import { logger } from '@/core/lib/logger';

// ML Kit does not expose frame/boundingBox in its public TypeScript types
// We use a narrow typed helper instead of `any`
interface MlKitElement {
  text: string;
  frame?: { top?: number };
  boundingBox?: { top?: number };
  lines?: MlKitElement[];
}

export const processImageForOCR = async (imageUri: string): Promise<ParsedReceipt | null> => {
  try {
    // 1. Optimize image size (If <= 2MB: NO COMPRESSION; If > 2MB: Compresses to 1MB-2MB range)
    const targetUri = await optimizeImageForOcr(imageUri);

    // 2. Run ML Kit OCR
    const result = await TextRecognition.recognize(targetUri);
    
    // Sort text blocks/lines vertically top-to-bottom for 100% accurate reading order
    let orderedText = result.text;
    if (result.blocks && result.blocks.length > 0) {
      const allLines: { text: string; top: number }[] = [];
      
      for (const block of result.blocks) {
        if (block.lines && block.lines.length > 0) {
          for (const line of block.lines) {
            const topPos = (line as unknown as MlKitElement).frame?.top ?? (line as unknown as MlKitElement).boundingBox?.top ?? 0;
            allLines.push({ text: line.text, top: topPos });
          }
        } else if (block.text) {
          const topPos = (block as unknown as MlKitElement).frame?.top ?? (block as unknown as MlKitElement).boundingBox?.top ?? 0;
          allLines.push({ text: block.text, top: topPos });
        }
      }

      if (allLines.length > 0) {
        allLines.sort((a, b) => a.top - b.top);
        orderedText = allLines.map(l => l.text).join('\n');
      }
    }

    logger.info('[OCR DEBUG] ML Kit Raw Ordered Text:\n' + orderedText);

    // 3. Pass OCR text to Regex Engine
    const parsedData = parsePaymentScreenshot(orderedText);
    logger.info('[OCR DEBUG] Parsed Result:\n' + JSON.stringify(parsedData, null, 2));
    
    if (parsedData) {
      return {
        ...parsedData,
        imageUri: targetUri,
      };
    }
    
    return null;
  } catch (error) {
    logger.error('Error processing image for OCR:', error);
    return null;
  }
};
