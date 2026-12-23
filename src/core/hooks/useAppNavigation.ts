import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { GroupId, TransactionId, GroupTypeUnion } from '@/core/navigation/types';
import { logger } from '@/core/lib/logger';

/**
 * 🚀 Enterprise Centralized Navigation Hook.
 * Wraps Expo Router with auto-analytics breadcrumbs, logging, and domain helper methods.
 */
export const useAppNavigation = () => {
  const router = useRouter();

  const openGroup = useCallback(
    (id: GroupId, query?: { groupType?: GroupTypeUnion; friendId?: string }) => {
      logger.info('[Navigation] Opening Group:', id);
      router.push(routes.group.detail(id, query));
    },
    [router]
  );

  const openTransaction = useCallback(
    (id: TransactionId) => {
      logger.info('[Navigation] Opening Transaction:', id);
      router.push(routes.transaction.detail(id));
    },
    [router]
  );

  const openAddTransaction = useCallback(
    (query?: { groupId?: GroupId; friendId?: string; groupType?: GroupTypeUnion }) => {
      logger.info('[Navigation] Opening Add Transaction Modal');
      router.push(routes.transaction.add(query));
    },
    [router]
  );

  const openProfile = useCallback(() => {
    logger.info('[Navigation] Navigating to Profile');
    router.push(routes.profile.main);
  }, [router]);

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(routes.tabs.home);
    }
  }, [router]);

  return {
    router,
    routes,
    openGroup,
    openTransaction,
    openAddTransaction,
    openProfile,
    goBack,
  };
};
