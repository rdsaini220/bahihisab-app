import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';
import type {
  BusinessType,
  BusinessTypeTemplate,
  InvoiceConfig,
  Shop,
  ShopMember,
} from '@/types/pos';

export interface CreateShopPayload {
  name: string;
  business_type: BusinessType;
  gstin?: string | null;
  upi_id?: string | null;
  phone?: string | null;
  address?: string | null;
  invoice_prefix?: string;
}

export interface ShopOnboardingResult {
  shop: Shop;
  accessToken: string;
  refreshToken: string;
  active_shop_id: string;
  active_shop_role: string;
}

export function useShopTemplates() {
  return useAppQuery<BusinessTypeTemplate[]>({
    queryKey: posQueryKeys.shop.templates,
    endpoint: '/shops/templates',
    policy: 'static',
    requireAuth: false,
  });
}

export function useMyShop() {
  return useAppQuery<Shop>({
    queryKey: posQueryKeys.shop.me,
    endpoint: '/shops/me',
    policy: 'detail',
  });
}

export function useCreateShop() {
  return useAppMutation<ShopOnboardingResult, CreateShopPayload>({
    endpoint: '/shops',
    method: 'POST',
    invalidateKeys: [posQueryKeys.shop.me],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Shop setup complete',
  });
}

export function useUpdateShop() {
  return useAppMutation<Shop, Partial<CreateShopPayload>>({
    endpoint: '/shops/me',
    method: 'PATCH',
    invalidateKeys: [posQueryKeys.shop.me],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Shop details updated',
  });
}

export function useUpdateInvoiceConfig() {
  return useAppMutation<Shop, InvoiceConfig>({
    endpoint: '/shops/me/invoice-config',
    method: 'PATCH',
    invalidateKeys: [posQueryKeys.shop.me, posQueryKeys.shop.invoiceConfig],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Invoice design saved',
  });
}

export function useShopMembers() {
  return useAppQuery<ShopMember[]>({
    queryKey: posQueryKeys.shop.members,
    endpoint: '/shops/me/members',
    policy: 'list',
  });
}
