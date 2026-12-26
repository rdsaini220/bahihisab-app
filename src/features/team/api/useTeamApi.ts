import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';
import type { ShopMember, ShopRole } from '@/types/pos';

export interface AddMemberPayload {
  mobile_number: string;
  name?: string;
  role: ShopRole;
  permissions_json?: Record<string, boolean>;
}

export interface UpdateMemberPayload {
  memberId: string;
  role?: ShopRole;
  status?: 'active' | 'inactive';
  permissions_json?: Record<string, boolean>;
}

export function useShopMembers() {
  return useAppQuery<ShopMember[]>({
    queryKey: posQueryKeys.shop.members,
    endpoint: '/shops/me/members',
    policy: 'list',
  });
}

export function useAddShopMember() {
  return useAppMutation<ShopMember, AddMemberPayload>({
    endpoint: '/shops/me/members',
    method: 'POST',
    invalidateKeys: [posQueryKeys.shop.members],
    showSuccessToast: true,
    showErrorToast: false,
    successMessage: 'Staff member added',
  });
}

export function useUpdateShopMember() {
  return useAppMutation<ShopMember, UpdateMemberPayload>({
    endpoint: (vars) => `/shops/me/members/${vars.memberId}`,
    method: 'PATCH',
    invalidateKeys: [posQueryKeys.shop.members],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Member permissions updated',
  });
}

export function useRemoveShopMember() {
  return useAppMutation<void, { memberId: string }>({
    endpoint: (vars) => `/shops/me/members/${vars.memberId}`,
    method: 'DELETE',
    invalidateKeys: [posQueryKeys.shop.members],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Staff member removed',
  });
}
