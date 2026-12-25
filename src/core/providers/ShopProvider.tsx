import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { toast } from '@/components/primitives/toast';
import { queryClient } from '@/core/config/queryClient';
import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { routes } from '@/core/navigation/routes';
import { useAuthStore } from '@/core/store/auth.store';
import { useCartStore } from '@/core/store/cart.store';
import { useCelebrationStore } from '@/core/store/celebration.store';
import { useErrorStore } from '@/core/store/error.store';
import { useImageViewerStore } from '@/core/store/imageViewer.store';
import { useOfflineQueueStore } from '@/core/store/offlineQueue.store';
import { useShopStore } from '@/core/store/shop.store';
import {
  fetchActiveShopProfile,
  requestSwitchActiveShop,
  useCreateShop,
  useDeleteShop,
  useMyShops,
  useRemoveShopLogo,
  useUploadShopLogo,
  type CreateShopPayload,
} from '@/features/shop/api/useShopApi';
import { ShopLimitModal } from '@/features/shop/components/ShopLimitModal';
import { ShopSwitcherSheet } from '@/features/shop/components/ShopSwitcherSheet';
import { useAppDialogStore } from '@/core/alert-dialog/useAppDialogStore';
import type { LocalImageAsset, Shop, ShopQuotaSummary, ShopRole, ShopSummaryItem } from '@/types/pos';

function getApiErrorMessage(err: unknown): string | undefined {
  const e = err as { response?: { data?: { message?: string; detail?: string } }; message?: string };
  return e?.response?.data?.message ?? e?.response?.data?.detail ?? e?.message;
}

interface ShopSessionContextValue {
  activeShop: Shop | null;
  activeShopRole: ShopRole | null;
  shops: ShopSummaryItem[];
  quota: ShopQuotaSummary | null;
  isLoadingShops: boolean;
  isSwitchingShop: boolean;
  isBusinessTypeLocked: boolean;
  hasMultipleShops: boolean;

  refreshShops: () => Promise<void>;
  switchShop: (shopId: string) => Promise<void>;
  createAndEnterShop: (payload: CreateShopPayload, logoAsset?: LocalImageAsset | null) => Promise<Shop | null>;
  deleteActiveShop: (confirmShopName: string) => Promise<boolean>;
  uploadShopLogo: (asset: LocalImageAsset) => Promise<Shop>;
  removeShopLogo: () => Promise<Shop>;
  openSwitcher: () => void;
  closeSwitcher: () => void;
  openCreateShop: () => void;
  openLimitModal: () => void;
  closeLimitModal: () => void;
}

const ShopSessionContext = createContext<ShopSessionContextValue | null>(null);

function extractErrorCode(err: unknown): string | undefined {
  const e = err as { response?: { data?: { error?: string; code?: string } } };
  return e?.response?.data?.error ?? e?.response?.data?.code;
}

function clearShopScopedCaches(): void {
  void queryClient.cancelQueries();
  queryClient.removeQueries({
    predicate: (q) =>
      Array.isArray(q.queryKey) &&
      q.queryKey[0] === 'pos' &&
      q.queryKey[1] !== 'shop' &&
      q.queryKey[1] !== 'templates',
  });
  queryClient.removeQueries({ queryKey: posQueryKeys.shop.me });
  queryClient.removeQueries({ queryKey: posQueryKeys.shop.members });
  useCartStore.getState().clearCart();
  useErrorStore.getState().clearError();
  useImageViewerStore.getState().close();
  useCelebrationStore.getState().resetCelebration();
}

export const ShopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const userToken = useAuthStore((s) => s.userToken);
  const setTokens = useAuthStore((s) => s.setTokens);
  const activeShop = useShopStore((s) => s.activeShop);
  const activeShopRole = useShopStore((s) => s.activeShopRole);
  const setActiveShop = useShopStore((s) => s.setActiveShop);
  const updateShopStore = useShopStore((s) => s.updateShop);
  const resetShopStore = useShopStore((s) => s.reset);
  const setLastSyncCursor = useShopStore((s) => s.setLastSyncCursor);

  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);
  const [isSwitchingShop, setIsSwitchingShop] = useState(false);
  const switchingRef = useRef(false);

  const shopsQuery = useMyShops(Boolean(userToken));
  const createMutation = useCreateShop();
  const deleteMutation = useDeleteShop();
  const uploadLogoMutation = useUploadShopLogo();
  const removeLogoMutation = useRemoveShopLogo();

  const shops = useMemo(() => shopsQuery.data?.shops ?? [], [shopsQuery.data?.shops]);
  const quota = shopsQuery.data?.quota ?? null;

  const refreshShops = useCallback(async () => {
    if (!useAuthStore.getState().userToken) return;
    await shopsQuery.refetch();
  }, [shopsQuery]);

  const performSwitch = useCallback(
    async (targetShopId: string) => {
      if (switchingRef.current) return;
      switchingRef.current = true;
      setIsSwitchingShop(true);
      try {
        const switchRes = await requestSwitchActiveShop(targetShopId);
        setTokens(switchRes.accessToken, switchRes.refreshToken);
        clearShopScopedCaches();
        setLastSyncCursor(null);

        const nextShop = await fetchActiveShopProfile();
        setActiveShop(nextShop, switchRes.active_shop_role as ShopRole);
        setIsSwitcherOpen(false);
        void queryClient.invalidateQueries({ queryKey: posQueryKeys.shop.list });
        void queryClient.invalidateQueries({ queryKey: posQueryKeys.shop.me });
        toast.success(`Switched to ${nextShop.name}`);
        router.replace(routes.tabs.home);
      } catch (err) {
        toast.error(getApiErrorMessage(err) || 'Could not switch shop.');
      } finally {
        switchingRef.current = false;
        setIsSwitchingShop(false);
      }
    },
    [router, setActiveShop, setLastSyncCursor, setTokens]
  );

  const switchShop = useCallback(
    async (targetShopId: string) => {
      if (switchingRef.current) return;
      if (activeShop?.id === targetShopId) {
        setIsSwitcherOpen(false);
        return;
      }
      const cartCount = useCartStore.getState().items.length;
      if (cartCount > 0) {
        setIsSwitcherOpen(false);
        useAppDialogStore.getState().show({
          type: 'confirm',
          title: 'Switch Shop & Clear Cart?',
          description: `You have ${cartCount} item(s) in your current bill. Switching shops will clear this cart.`,
          confirmLabel: 'Switch Shop',
          cancelLabel: 'Cancel',
          destructive: true,
          onConfirm: () => performSwitch(targetShopId),
        });
        return;
      }
      await performSwitch(targetShopId);
    },
    [activeShop?.id, performSwitch]
  );

  const createAndEnterShop = useCallback(
    async (payload: CreateShopPayload, logoAsset?: LocalImageAsset | null): Promise<Shop | null> => {
      try {
        const result = await createMutation.mutateAsync(payload);
        setTokens(result.accessToken, result.refreshToken);
        clearShopScopedCaches();
        setLastSyncCursor(null);

        let createdShop = result.shop;
        setActiveShop(createdShop, result.active_shop_role as ShopRole);

        if (logoAsset) {
          try {
            createdShop = await uploadLogoMutation.mutateAsync(logoAsset);
            updateShopStore(createdShop);
          } catch {
            toast.warning('Shop created, but logo upload failed. You can add it from Shop Profile.');
          }
        }

        await queryClient.invalidateQueries({ queryKey: posQueryKeys.shop.list });
        await queryClient.invalidateQueries({ queryKey: posQueryKeys.shop.me });
        toast.success(`${createdShop.name} is ready!`);
        return createdShop;
      } catch (err) {
        if (extractErrorCode(err) === 'SHOP_LIMIT_REACHED') {
          setIsLimitModalOpen(true);
          return null;
        }
        toast.error(getApiErrorMessage(err) || 'Could not create shop.');
        return null;
      }
    },
    [createMutation, setActiveShop, setLastSyncCursor, setTokens, updateShopStore, uploadLogoMutation]
  );

  const deleteActiveShop = useCallback(
    async (confirmShopName: string): Promise<boolean> => {
      try {
        const deletedId = activeShop?.id;
        const res = await deleteMutation.mutateAsync({ confirm_shop_name: confirmShopName });
        setTokens(res.accessToken, res.refreshToken);
        if (deletedId) {
          useOfflineQueueStore.getState().removeByShop(deletedId);
        }
        clearShopScopedCaches();
        setLastSyncCursor(null);

        if (res.needs_shop_setup || !res.active_shop_id) {
          resetShopStore();
          await queryClient.invalidateQueries({ queryKey: posQueryKeys.shop.list });
          toast.success('Shop deleted. Your account is safe — create a new shop to continue.');
          router.replace(routes.auth.shopSetup);
          return true;
        }

        const nextShop = await fetchActiveShopProfile();
        setActiveShop(nextShop, (res.active_shop_role ?? 'owner') as ShopRole);
        await queryClient.invalidateQueries({ queryKey: posQueryKeys.shop.list });
        toast.success(`Shop deleted. Switched to ${nextShop.name}.`);
        router.replace(routes.tabs.home);
        return true;
      } catch (err) {
        toast.error(getApiErrorMessage(err) || 'Could not delete shop.');
        return false;
      }
    },
    [activeShop?.id, deleteMutation, resetShopStore, router, setActiveShop, setLastSyncCursor, setTokens]
  );

  const uploadShopLogo = useCallback(
    async (asset: LocalImageAsset): Promise<Shop> => {
      const updated = await uploadLogoMutation.mutateAsync(asset);
      updateShopStore({ logo_url: updated.logo_url, version_number: updated.version_number });
      toast.success('Shop logo updated');
      return updated;
    },
    [updateShopStore, uploadLogoMutation]
  );

  const removeShopLogo = useCallback(async (): Promise<Shop> => {
    const updated = await removeLogoMutation.mutateAsync();
    updateShopStore({ logo_url: null, version_number: updated.version_number });
    return updated;
  }, [removeLogoMutation, updateShopStore]);

  const openSwitcher = useCallback(() => {
    setIsSwitcherOpen(true);
    void refreshShops();
  }, [refreshShops]);

  const closeSwitcher = useCallback(() => setIsSwitcherOpen(false), []);
  const openLimitModal = useCallback(() => setIsLimitModalOpen(true), []);
  const closeLimitModal = useCallback(() => setIsLimitModalOpen(false), []);

  const openCreateShop = useCallback(() => {
    setIsSwitcherOpen(false);
    if (quota && !quota.can_create_shop) {
      setIsLimitModalOpen(true);
      return;
    }
    router.push({ pathname: routes.auth.shopSetup, params: { mode: 'create' } });
  }, [quota, router]);

  const activeSummary = useMemo(
    () => shops.find((s) => s.shop_id === activeShop?.id),
    [activeShop?.id, shops]
  );

  const value = useMemo<ShopSessionContextValue>(
    () => ({
      activeShop,
      activeShopRole,
      shops,
      quota,
      isLoadingShops: shopsQuery.isLoading || shopsQuery.isFetching,
      isSwitchingShop,
      isBusinessTypeLocked: Boolean(
        activeShop?.is_business_type_locked ?? activeSummary?.is_business_type_locked
      ),
      hasMultipleShops: shops.length > 1,
      refreshShops,
      switchShop,
      createAndEnterShop,
      deleteActiveShop,
      uploadShopLogo,
      removeShopLogo,
      openSwitcher,
      closeSwitcher,
      openCreateShop,
      openLimitModal,
      closeLimitModal,
    }),
    [
      activeShop,
      activeShopRole,
      activeSummary?.is_business_type_locked,
      closeLimitModal,
      closeSwitcher,
      createAndEnterShop,
      deleteActiveShop,
      isSwitchingShop,
      openCreateShop,
      openLimitModal,
      openSwitcher,
      quota,
      refreshShops,
      removeShopLogo,
      shops,
      shopsQuery.isFetching,
      shopsQuery.isLoading,
      switchShop,
      uploadShopLogo,
    ]
  );

  return (
    <ShopSessionContext.Provider value={value}>
      {children}
      <ShopSwitcherSheet
        visible={isSwitcherOpen}
        shops={shops}
        quota={quota}
        activeShopId={activeShop?.id ?? null}
        isSwitching={isSwitchingShop}
        onClose={closeSwitcher}
        onSelectShop={(id) => void switchShop(id)}
        onCreateNew={openCreateShop}
        onUpgrade={() => {
          setIsSwitcherOpen(false);
          router.push(routes.settings.subscription);
        }}
      />
      <ShopLimitModal
        visible={isLimitModalOpen}
        quota={quota}
        onClose={closeLimitModal}
        onUpgrade={() => {
          setIsLimitModalOpen(false);
          router.push(routes.settings.subscription);
        }}
      />
    </ShopSessionContext.Provider>
  );
};

export function useShopSession(): ShopSessionContextValue {
  const ctx = useContext(ShopSessionContext);
  if (!ctx) {
    throw new Error('useShopSession must be used within ShopProvider');
  }
  return ctx;
}
