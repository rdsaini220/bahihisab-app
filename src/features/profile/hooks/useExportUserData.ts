import { useState, useCallback } from 'react';
import { httpClient } from '@/core/lib/axios';
import { ApiResponse } from '@/types/common';
import { toast } from '@/components/primitives/toast';
import { logger } from '@/core/lib/logger';
import { saveAndShareFile } from '@/core/utils/fileExport';
import { UserDataExportResponse } from '../types';

export type PersonalExportFormat = 'json' | 'csv';

export const useExportUserData = () => {
  const [isExporting, setIsExporting] = useState(false);

  const exportData = useCallback(async (format: PersonalExportFormat = 'json') => {
    try {
      setIsExporting(true);

      const dateTag = new Date().toISOString().slice(0, 10);

      if (format === 'csv') {
        const response = await httpClient.get<string>('/users/me/export', {
          params: { format: 'csv' },
          responseType: 'text',
        });

        const csvContent =
          typeof response.data === 'string' ? response.data : String(response.data ?? '');
        if (!csvContent.trim()) {
          throw new Error('No ledger data available to export');
        }

        const result = await saveAndShareFile({
          content: csvContent,
          fileName: `bahipen_ledger_export_${dateTag}.csv`,
          mimeType: 'text/csv',
          dialogTitle: 'BahiPen Transaction Ledger (CSV)',
        });

        if (result.cancelled) {
          return;
        }
        return;
      }

      const response = await httpClient.get<ApiResponse<UserDataExportResponse>>(
        '/users/me/export',
        {
          params: { format: 'json' },
        }
      );

      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.message || 'Failed to generate data export');
      }

      const jsonString = JSON.stringify(response.data.data, null, 2);
      const result = await saveAndShareFile({
        content: jsonString,
        fileName: `bahipen_data_export_${dateTag}.json`,
        mimeType: 'application/json',
        dialogTitle: 'BahiPen Personal Data Export (DPDP)',
      });

      if (result.cancelled) {
        return;
      }
    } catch (error: unknown) {
      const err = error as Error;
      logger.info('Failed to export user data:', err.message);
      toast.error(err.message || 'Failed to export data. Please try again.');
    } finally {
      setIsExporting(false);
    }
  }, []);

  return {
    exportData,
    isExporting,
  };
};
