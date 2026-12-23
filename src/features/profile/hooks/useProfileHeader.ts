import { useAuthStore } from '@/core/store/auth.store';
import { useCallback, useState } from 'react';

/**
 * Custom Hook to handle Profile Header logic:
 * - Verification modal state
 * - Auth Store synchronization
 */
export const useProfileHeader = () => {
  const user = useAuthStore((state) => state.user);

  // --- Verification modal state ---
  const [verifyModal, setVerifyModal] = useState<{
    isOpen: boolean;
    type: 'email' | 'phone';
    identifier: string;
  }>({
    isOpen: false,
    type: 'email',
    identifier: '',
  });

  const closeVerifyModal = useCallback(() => {
    setVerifyModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const openVerifyModal = useCallback((type: 'email' | 'phone', identifier: string) => {
    setVerifyModal({ isOpen: true, type, identifier });
  }, []);

  return {
    user,
    // Verification
    verifyModal,
    openVerifyModal,
    closeVerifyModal,
  };
};
