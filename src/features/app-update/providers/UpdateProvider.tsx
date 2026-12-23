import React, { useState } from 'react';
import * as Updates from 'expo-updates';
import { Linking } from 'react-native';
import { logger } from '@/core/lib/logger';
import { AppUpdateModal } from '../components/AppUpdateModal';
import { useForceUpdate } from '../hooks/useForceUpdate';

interface UpdateProviderProps {
  children: React.ReactNode;
}

export const UpdateProvider: React.FC<UpdateProviderProps> = ({ children }) => {
  const { isUpdatePending } = Updates.useUpdates();
  const { requiresForceUpdate, hasSoftUpdate, storeUrl } = useForceUpdate();

  const [dismissedSoftUpdate, setDismissedSoftUpdate] = useState(false);

  // Note: Expo automatically checks for OTA updates on startup based on app.json config.
  // We rely on `isUpdatePending` from `Updates.useUpdates()` to know when it's ready.

  const handleUpdate = async () => {
    try {
      if (requiresForceUpdate || hasSoftUpdate) {
        if (storeUrl) {
          const canOpen = await Linking.canOpenURL(storeUrl);
          if (canOpen) {
            await Linking.openURL(storeUrl);
          } else {
            logger.warn('Cannot open store URL:', storeUrl);
          }
        }
      } else if (isUpdatePending) {
        try {
          await Updates.reloadAsync();
        } catch (err) {
          logger.error('Failed to reload app:', err);
        }
      }
    } catch (err) {
      logger.error('Failed to handle update:', err);
    }
  };

  const handleLater = () => {
    setDismissedSoftUpdate(true);
  };

  // Logic to determine if we should show the modal
  let showModal = false;
  if (requiresForceUpdate) {
    showModal = true;
  } else if ((hasSoftUpdate || isUpdatePending) && !dismissedSoftUpdate) {
    showModal = true;
  }

  const isForce = requiresForceUpdate;
  const updateLabel = (requiresForceUpdate || hasSoftUpdate) ? "Update Now" : "Relaunch now";

  return (
    <>
      {children}
      <AppUpdateModal
        visible={showModal}
        isForceUpdate={isForce}
        updateLabel={updateLabel}
        onUpdate={handleUpdate}
        onLater={handleLater}
      />
    </>
  );
};
