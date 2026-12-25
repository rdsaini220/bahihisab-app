import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { KeyboardSheet } from '@/components/ui/modals/KeyboardSheet';
import { toast } from '@/components/primitives/toast';
import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useTheme } from '@/core/hooks/useTheme';
import { httpClient } from '@/core/lib/axios';
import { saveAndShareFile } from '@/core/utils/fileExport';
import type { ApiResponse } from '@/types/common';

interface BulkImportRowError {
  row_number: number;
  barcode?: string | null;
  error: string;
}

interface BulkImportResult {
  total_rows: number;
  imported_count: number;
  failed_count: number;
  errors: BulkImportRowError[];
}

const SAMPLE_CSV = [
  'name,barcode,category,unit,purchase_price,selling_price,mrp,tax_rate,opening_stock',
  'Tata Salt 1kg,8904043901015,Grocery,pcs,24,28,28,0,20',
  'Fortune Sunlite Oil 1L,8906007281115,Oil,ltr,132,145,155,5,12',
].join('\n');

interface ImportProductsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ImportProductsModal: React.FC<ImportProductsModalProps> = ({ visible, onClose }) => {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<BulkImportResult | null>(null);

  const handleClose = () => {
    setResult(null);
    onClose();
  };

  const handleDownloadSample = async () => {
    try {
      await saveAndShareFile({
        content: SAMPLE_CSV,
        fileName: 'bahihisab-products-sample.csv',
        mimeType: 'text/csv',
        dialogTitle: 'Share Sample Product CSV',
      });
    } catch {
      toast.error('Unable to share sample CSV file.');
    }
  };

  const handlePickAndUpload = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: [
          'text/csv',
          'text/comma-separated-values',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-excel',
        ],
        copyToCacheDirectory: true,
      });

      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];

      setUploading(true);
      setResult(null);

      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        name: asset.name || 'products.csv',
        type: asset.mimeType || 'text/csv',
      } as unknown as Blob);

      const res = await httpClient.post<ApiResponse<BulkImportResult>>(
        '/products/import',
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 60000,
        }
      );

      if (!res.data.success) {
        toast.error(res.data.message || 'Import failed.');
        return;
      }

      const data = res.data.data;
      setResult(data);
      void queryClient.invalidateQueries({ queryKey: posQueryKeys.products.all });
      void queryClient.invalidateQueries({ queryKey: posQueryKeys.inventory.alerts });

      if (data.imported_count > 0) {
        toast.success(`${data.imported_count} product(s) imported!`);
      } else {
        toast.error('No products imported. Check file errors below.');
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Import failed. Check CSV / Excel columns and try again.';
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <KeyboardSheet
      visible={visible}
      onClose={handleClose}
      header={
        <View className="mb-3 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text size="s2" className="font-bold text-foreground">
              Import Products (CSV / Excel)
            </Text>
            <Text size="c1" variant="muted">
              Ek saath saare items inventory mein add karein
            </Text>
          </View>
          <Pressable
            onPress={handleClose}
            className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
            <Ionicons name="close" size={20} color={colors.foreground} />
          </Pressable>
        </View>
      }>
      <View className="gap-3.5">
        <View className="rounded-2xl border border-border bg-background p-3.5">
          <Text size="c1" className="font-bold text-foreground">
            Required columns
          </Text>
          <Text size="c1" variant="muted" className="mt-1 leading-5">
            name, selling_price{'\n'}
            Optional: barcode, category, unit, purchase_price, mrp, tax_rate, opening_stock
          </Text>
          <Pressable
            onPress={() => void handleDownloadSample()}
            className="mt-3 flex-row items-center gap-1.5 self-start rounded-full bg-emerald-soft px-3.5 py-1.5 active:opacity-75">
            <Ionicons name="download-outline" size={15} color={colors.primary} />
            <Text size="c1" className="font-bold text-primary">
              Download Sample CSV
            </Text>
          </Pressable>
        </View>

        {result ? (
          <View className="gap-2 rounded-2xl border border-border bg-background p-3.5">
            <View className="flex-row items-center justify-between">
              <Text size="p2" className="font-bold text-foreground">
                Import Summary
              </Text>
              <Text size="c1" variant="muted" style={{ fontVariant: ['tabular-nums'] }}>
                {result.total_rows} rows
              </Text>
            </View>
            <View className="flex-row gap-2">
              <View className="flex-1 rounded-xl bg-emerald-soft p-2.5">
                <Text size="c1" className="font-semibold text-primary">
                  Added
                </Text>
                <Text
                  size="s1"
                  className="font-bold text-primary"
                  style={{ fontVariant: ['tabular-nums'] }}>
                  {result.imported_count}
                </Text>
              </View>
              <View className="flex-1 rounded-xl bg-error-soft p-2.5">
                <Text size="c1" className="font-semibold text-error-dark dark:text-error">
                  Skipped
                </Text>
                <Text
                  size="s1"
                  className="font-bold text-error-dark dark:text-error"
                  style={{ fontVariant: ['tabular-nums'] }}>
                  {result.failed_count}
                </Text>
              </View>
            </View>

            {result.errors.length > 0 ? (
              <View className="mt-1 gap-1">
                {result.errors.slice(0, 5).map((e, i) => (
                  <Text key={`${e.row_number}-${i}`} size="c1" variant="muted">
                    • Row {e.row_number}: {e.error}
                  </Text>
                ))}
                {result.errors.length > 5 ? (
                  <Text size="c1" variant="muted">
                    ...and {result.errors.length - 5} more row(s)
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        <Button
          variant="secondary"
          label={uploading ? 'Uploading...' : 'Choose CSV / Excel File'}
          loading={uploading}
          disabled={uploading}
          leftIcon={<Ionicons name="cloud-upload-outline" size={18} color={colors.highlight} />}
          onPress={() => void handlePickAndUpload()}
        />
      </View>
    </KeyboardSheet>
  );
};
