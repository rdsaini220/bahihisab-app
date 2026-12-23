import React, { memo, useCallback } from 'react';
import { Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { TransactionItem } from '@/features/group-details/types';
import {
  FilteredTransactionsContent,
  FilteredTransactionsFilterInput,
} from './FilteredTransactionsContent';

interface FilteredTransactionsModalProps {
  filters: FilteredTransactionsFilterInput | null;
  onClose: () => void;
}

/**
 * Full-page pageSheet Modal mirroring DatePickerModal presentation:
 * slides smoothly from bottom with bold title, subtitle, circular X close button,
 * hero summary total card, SearchBar, and paginated filtered transactions list.
 */
export const FilteredTransactionsModal = memo<FilteredTransactionsModalProps>(
  ({ filters, onClose }) => {
    const router = useRouter();

    const handleSelectTransaction = useCallback(
      (item: TransactionItem) => {
        onClose();
        router.push(
          routes.transaction.detail(String(item.id), {
            groupId: item.group_id ? String(item.group_id) : '',
          })
        );
      },
      [onClose, router]
    );

    return (
      <Modal
        visible={Boolean(filters)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={onClose}>
        {filters && (
          <FilteredTransactionsContent
            filters={filters}
            onClose={onClose}
            onSelectTransaction={handleSelectTransaction}
            enabled={Boolean(filters)}
          />
        )}
      </Modal>
    );
  }
);

FilteredTransactionsModal.displayName = 'FilteredTransactionsModal';
