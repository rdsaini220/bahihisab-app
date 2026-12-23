import React, { useCallback } from 'react';
import { AlertDialog } from '@/components/primitives/alert-dialog/AlertDialog';
import { useAppDialogStore } from './useAppDialogStore';

export const AppAlertDialog: React.FC = () => {
  const { state, hide, setSubmitting } = useAppDialogStore();

  const handleClose = useCallback(() => {
    if (state.isSubmitting) return;
    hide();
  }, [hide, state.isSubmitting]);

  const handleConfirm = useCallback(async () => {
    if (!state.onConfirm) {
      hide();
      return;
    }
    try {
      setSubmitting(true);
      const maybePromise = state.onConfirm();
      if (maybePromise instanceof Promise) {
        await maybePromise;
      }
    } catch {
      // Prevent unhandled promise rejections if async action fails
    } finally {
      setSubmitting(false);
      hide();
    }
  }, [state.onConfirm, hide, setSubmitting]);

  if (!state.isOpen || !state.type) return null;

  const isConfirm = state.type === 'confirm';
  const primaryLabel =
    state.confirmLabel ?? (isConfirm ? 'Confirm' : state.type === 'error' ? 'OK' : 'OK');
  const secondaryLabel = state.cancelLabel ?? (isConfirm ? 'Cancel' : 'Close');

  const variant = state.destructive ? 'danger' : 'primary';

  return (
    <AlertDialog
      visible={state.isOpen}
      onClose={handleClose}
      title={state.title}
      description={state.description || ''}
      cancelLabel={secondaryLabel}
      confirmLabel={primaryLabel}
      onConfirm={handleConfirm}
      variant={variant}
      loading={state.isSubmitting}
    />
  );
};
