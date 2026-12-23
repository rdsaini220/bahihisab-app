import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useImageUpload, FileCategory } from '@/core/hooks/useImageUpload';
import { useAppMutation } from '@/core/hooks/useAppQuery';
import { useImportStatusQuery, groupDetailsQueryKeys } from '../../../hooks/useGroupDetails';
import { queryKeys } from '@/core/constants/queryKeys';
import { ImportInitResponse, ImportProcessResponse, ImportStep } from '../../../types';
import { IMPORT_SOURCES } from './constants';
import { SourceStep } from './steps/SourceStep';
import { MappingStep } from './steps/MappingStep';
import { StatusStep } from './steps/StatusStep';
import { StepIndicator } from './steps/StepIndicator';
import { logger } from '@/core/lib/logger';

interface ImportTransactionsProps {
  groupId: string;
  onBack: () => void;
  onSuccess: () => void;
  enabled?: boolean;
  memberNames?: string[];
  currency?: string;
}

export const ImportTransactions = ({
  groupId,
  onBack,
  onSuccess,
  enabled = true,
  memberNames,
  currency,
}: ImportTransactionsProps) => {
  const { colors } = useTheme();
  const queryClient = useQueryClient();

  // --- State ---
  const [step, setStep] = useState<ImportStep>('SELECT_SOURCE');
  const [dataType, setDataType] = useState<string>(IMPORT_SOURCES[0].id);
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [importData, setImportData] = useState<ImportInitResponse | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  // --- Hooks & Mutations ---
  const { mutateAsync: uploadFile } = useImageUpload();

  const { mutateAsync: initImportAction } = useAppMutation<
    ImportInitResponse,
    { attachment_id: string; data_type: string; mapping: boolean }
  >({
    endpoint: (vars) => `/groups/${groupId}/import/${vars.attachment_id}/init`,
    method: 'POST',
    showErrorToast: true,
    invalidateKeys: [
      groupDetailsQueryKeys.groupLedger(groupId),
      groupDetailsQueryKeys.groupBalances(groupId),
      groupDetailsQueryKeys.groupTransactions(groupId),
      groupDetailsQueryKeys.groupDetails(groupId),
      groupDetailsQueryKeys.groupActivityLog(groupId),
      queryKeys.dashboard,
    ],
  });

  const { mutateAsync: processImportAction } = useAppMutation<
    ImportProcessResponse,
    { import_id: string; mapping: Record<string, string>; data_type?: string }
  >({
    endpoint: (vars) => `/groups/${groupId}/import/${vars.import_id}/process`,
    method: 'POST',
    showErrorToast: true,
    invalidateKeys: [
      groupDetailsQueryKeys.groupLedger(groupId),
      groupDetailsQueryKeys.groupBalances(groupId),
      groupDetailsQueryKeys.groupTransactions(groupId),
      groupDetailsQueryKeys.groupDetails(groupId),
      groupDetailsQueryKeys.groupActivityLog(groupId),
      queryKeys.dashboard,
      queryKeys.groups,
      queryKeys.myGroups,
    ],
  });

  // --- Status Check & Cooldown Logic ---
  const {
    data: importStatus,
    refetch: refetchStatus,
    isLoading: isInitialStatusLoading,
  } = useImportStatusQuery(groupId, enabled);

  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (step !== 'PROCESSING' || !importData?.import_id) return;

    if (importStatus?.import_id === importData.import_id) {
      if (importStatus.status === 'COMPLETED') {
        const keys = [
          groupDetailsQueryKeys.groupLedger(groupId),
          groupDetailsQueryKeys.groupBalances(groupId),
          groupDetailsQueryKeys.groupTransactions(groupId),
          groupDetailsQueryKeys.groupDetails(groupId),
          groupDetailsQueryKeys.groupActivityLog(groupId),
          queryKeys.dashboard,
          queryKeys.groups,
          queryKeys.myGroups,
        ];
        void Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
        setStep('SUCCESS');
        return;
      }
      if (importStatus.status === 'FAILED') {
        const firstErr = importStatus.errors?.[0];
        const msg =
          typeof firstErr === 'string'
            ? firstErr
            : firstErr && typeof firstErr === 'object' && 'error' in firstErr
              ? String((firstErr as { error?: unknown }).error || '')
              : '';
        setError(msg || 'Failed to process transactions');
        setStep('ERROR');
        return;
      }
    }

    const timer = setInterval(() => {
      void refetchStatus();
    }, 2500);
    return () => clearInterval(timer);
  }, [step, importData?.import_id, importStatus, groupId, queryClient, refetchStatus]);

  const handleCheckStatus = () => {
    if (cooldown > 0) return;
    void refetchStatus();
    setCooldown(15);
  };

  // --- Handlers ---
  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'text/csv',
          'text/comma-separated-values',
          'application/csv',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-excel',
          'text/plain',
        ],
        copyToCacheDirectory: true,
      });

      if (!result.canceled) {
        setFile(result.assets[0]);
        setError(null);
      }
    } catch (err) {
      logger.error('Document picker error:', err);
      setError('Failed to pick document');
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setStep('UPLOADING');
    try {
      const res = await uploadFile({
        fileUri: file.uri,
        entity_type: FileCategory.IMPORT_DATA,
        related_entity_id: '',
        mimeType: file.mimeType,
        fileName: file.name,
      });

      const attachment_id = 'attachment_id' in res ? res.attachment_id : res.id;

      const data = await initImportAction({
        attachment_id,
        data_type: dataType,
        mapping: false,
      });

      setImportData(data);
      setMapping(data.suggested_mapping || {});

      if (data.column_mapping_required) {
        setStep('MAPPING');
      } else {
        setStep('PROCESSING');
        void refetchStatus();
      }
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || 'Something went wrong during file upload');
      setStep('ERROR');
    }
  };

  const handleProcess = async (importId?: string, finalMapping?: Record<string, string>) => {
    const id = importId || importData?.import_id;
    const map = finalMapping || mapping;
    if (!id) return;

    setStep('PROCESSING');
    try {
      await processImportAction({
        import_id: id,
        mapping: map,
        data_type: dataType,
      });
      void refetchStatus();
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || 'Failed to process transactions');
      setStep('ERROR');
    }
  };

  const renderContent = () => {
    if (isInitialStatusLoading) {
      return (
        <View className="flex-1 items-center justify-center py-20">
          <ActivityIndicator size="large" color={colors.primary} />
          <Text size="p2" variant="muted" className="mt-4 font-bold">
            Syncing import status...
          </Text>
        </View>
      );
    }

    if (importStatus?.status === 'PROCESSING' && step === 'SELECT_SOURCE') {
      return (
        <View className="flex-1 justify-center px-2 py-8">
          <EmptyState
            title="Import In Progress"
            description="We are currently processing your transactions. This might take a few moments."
            icon="time-outline"
            actionLabel={cooldown > 0 ? `Check Status (${cooldown}s)` : 'Check Status'}
            onAction={handleCheckStatus}
          />
        </View>
      );
    }

    switch (step) {
      case 'SELECT_SOURCE':
        return (
          <SourceStep
            dataType={dataType}
            onDataTypeChange={setDataType}
            file={file}
            onPickDocument={() => void pickDocument()}
            onClearFile={() => {
              setFile(null);
              setError(null);
            }}
            onContinue={() => void handleUpload()}
            memberNames={memberNames}
            currency={currency}
          />
        );
      case 'MAPPING':
        return (
          <MappingStep
            importData={importData}
            mapping={mapping}
            onMappingChange={(col, val) => setMapping((prev) => ({ ...prev, [col]: val }))}
            onProcess={() => void handleProcess()}
          />
        );
      case 'UPLOADING':
      case 'PROCESSING':
      case 'SUCCESS':
      case 'ERROR':
        return (
          <StatusStep
            type={step}
            error={error}
            onRetry={() => {
              setFile(null);
              setStep('SELECT_SOURCE');
              void refetchStatus();
            }}
            onCancel={onBack}
            onFinish={onSuccess}
          />
        );
    }
  };

  return (
    <View className="bg-card flex-1">
      {importStatus?.status !== 'PROCESSING' && !isInitialStatusLoading && (
        <StepIndicator currentStep={step} />
      )}
      <View className="flex-1">{renderContent()}</View>
    </View>
  );
};
