import { useState, useCallback } from 'react';
import { httpClient } from '@/core/lib/axios';
import { toast } from '@/components/primitives/toast';
import { logger } from '@/core/lib/logger';
import { saveAndShareFile } from '@/core/utils/fileExport';

export type GroupExportFormat = 'csv' | 'excel';

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let output = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;

    output += BASE64_CHARS[b0 >> 2];
    output += BASE64_CHARS[((b0 & 3) << 4) | (b1 >> 4)];
    output += i + 1 < bytes.length ? BASE64_CHARS[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    output += i + 2 < bytes.length ? BASE64_CHARS[b2 & 63] : '=';
  }
  return output;
}

function slugifyGroupName(name?: string): string {
  if (!name) return 'group';
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug.slice(0, 40) || 'group';
}

export const useReportExport = () => {
  const [isExporting, setIsExporting] = useState(false);

  const exportGroupReport = useCallback(
    async ({
      groupId,
      groupName,
      format = 'csv',
    }: {
      groupId: string;
      groupName?: string;
      format?: GroupExportFormat;
    }): Promise<boolean> => {
      if (!groupId) return false;
      try {
        setIsExporting(true);
        const ext = format === 'excel' ? 'xlsx' : 'csv';
        const slug = slugifyGroupName(groupName);
        const dateTag = new Date().toISOString().slice(0, 10);
        const fileName = `bahipen-${slug}-${dateTag}.${ext}`;

        if (format === 'excel') {
          const res = await httpClient.get<ArrayBuffer>(`/reports/group/${groupId}/export`, {
            params: { format: 'excel', range_option: 'all_time' },
            responseType: 'arraybuffer',
          });
          const base64 = arrayBufferToBase64(res.data);
          const result = await saveAndShareFile({
            content: base64,
            fileName,
            mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            dialogTitle: `${groupName || 'Group'} Backup (Excel)`,
            encoding: 'base64',
          });
          if (result.cancelled) {
            return false;
          }
          return true;
        }

        const res = await httpClient.get<string>(`/reports/group/${groupId}/export`, {
          params: { format: 'csv', range_option: 'all_time' },
          responseType: 'text',
        });
        const csvContent = typeof res.data === 'string' ? res.data : String(res.data ?? '');
        const result = await saveAndShareFile({
          content: csvContent,
          fileName,
          mimeType: 'text/csv',
          dialogTitle: `${groupName || 'Group'} Backup (CSV)`,
        });
        if (result.cancelled) {
          return false;
        }
        return true;
      } catch (error: unknown) {
        const err = error as Error;
        logger.info('Group export failed:', err.message);
        toast.error(err.message || 'Failed to export group report.');
        return false;
      } finally {
        setIsExporting(false);
      }
    },
    []
  );

  return {
    exportGroupReport,
    isExporting,
  };
};
