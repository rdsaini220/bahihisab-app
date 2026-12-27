import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';
import { httpClient } from '@/core/lib/axios';
import type { ApiResponse } from '@/types/common';
import type {
  BusinessType,
  BusinessTypeTemplate,
  LocalImageAsset,
  Shop,
  ShopDeleteResponse,
  ShopListResponse,
  ShopQuotaSummary,
  ShopSummaryItem,
} from '@/types/pos';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export interface CreateShopPayload {
  name: string;
  business_type: BusinessType;
  gstin?: string | null;
  upi_id?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  invoice_prefix?: string;
  track_inventory?: boolean;
  allow_negative_stock?: boolean;
}

export interface ShopOnboardingResult {
  shop: Shop;
  accessToken: string;
  refreshToken: string;
  active_shop_id: string;
  active_shop_role: string;
  quota?: ShopQuotaSummary | null;
  shops?: ShopSummaryItem[];
}

export interface SwitchShopResponse {
  accessToken: string;
  refreshToken: string;
  active_shop_id: string;
  active_shop_role: string;
  needs_shop_setup: boolean;
  shops: Array<{
    shop_id: string;
    shop_name: string;
    business_type: BusinessType;
    role: string;
    logo_url?: string | null;
  }>;
}

export function useBusinessTypes() {
  return useAppQuery<BusinessTypeTemplate[]>({
    queryKey: posQueryKeys.shop.templates,
    endpoint: '/shops/business-types',
    policy: 'static',
    requireAuth: false,
  });
}

export function useMyShops(enabled = true) {
  return useAppQuery<ShopListResponse>({
    queryKey: posQueryKeys.shop.list,
    endpoint: '/shops',
    policy: 'detail',
    queryOptions: { enabled },
  });
}

export function useMyShop(enabled = true) {
  return useAppQuery<Shop>({
    queryKey: posQueryKeys.shop.me,
    endpoint: '/shops/me',
    policy: 'detail',
    queryOptions: { enabled },
  });
}

export function useCreateShop() {
  return useAppMutation<ShopOnboardingResult, CreateShopPayload>({
    endpoint: '/shops',
    method: 'POST',
    invalidateKeys: [posQueryKeys.shop.me, posQueryKeys.shop.list],
    showSuccessToast: false,
    showErrorToast: false,
  });
}

export function useUpdateShop() {
  return useAppMutation<Shop, Partial<CreateShopPayload>>({
    endpoint: '/shops/me',
    method: 'PATCH',
    invalidateKeys: [posQueryKeys.shop.me, posQueryKeys.shop.list],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Shop details updated',
  });
}

export function useUpdateShopModules() {
  return useAppMutation<Shop, { enabled_modules: Record<string, boolean> }>({
    endpoint: '/shops/me/modules',
    method: 'PATCH',
    invalidateKeys: [posQueryKeys.shop.me, posQueryKeys.shop.modules],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Modules updated',
  });
}

export function useDeleteShop() {
  return useAppMutation<ShopDeleteResponse, { confirm_shop_name: string }>({
    endpoint: '/shops/me',
    method: 'DELETE',
    showSuccessToast: false,
    showErrorToast: false,
  });
}

export function useUploadShopLogo() {
  const queryClient = useQueryClient();
  return useMutation<Shop, Error, LocalImageAsset>({
    mutationFn: async (asset) => {
      const formData = new FormData();
      const fileName = asset.fileName || asset.uri.split('/').pop() || 'shop-logo.jpg';
      const mimeType = asset.mimeType || (fileName.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');
      formData.append('file', {
        uri: asset.uri,
        name: fileName,
        type: mimeType,
      } as unknown as Blob);

      const res = await httpClient.post<ApiResponse<Shop>>('/shops/me/logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: posQueryKeys.shop.me });
      void queryClient.invalidateQueries({ queryKey: posQueryKeys.shop.list });
    },
  });
}

export function useRemoveShopLogo() {
  return useAppMutation<Shop, void>({
    endpoint: '/shops/me/logo',
    method: 'DELETE',
    invalidateKeys: [posQueryKeys.shop.me, posQueryKeys.shop.list],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Shop logo removed',
  });
}

export async function requestSwitchActiveShop(shopId: string): Promise<SwitchShopResponse> {
  const res = await httpClient.post<ApiResponse<SwitchShopResponse>>('/auth/switch-shop', {
    shop_id: shopId,
  });
  return res.data.data;
}

export async function fetchActiveShopProfile(): Promise<Shop> {
  const res = await httpClient.get<ApiResponse<Shop>>('/shops/me');
  return res.data.data;
}
