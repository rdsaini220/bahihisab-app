import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';

export interface SubscriptionCheckoutPayload {
  plan_price_id: string;
  coupon_code?: string | null;
}

export interface SubscriptionCheckoutResponse {
  subscription_id: string;
  payment_id: string;
  gateway: string;
  gateway_order_id: string;
  amount: string;
  gst_amount: string;
  total_paid: string;
  currency: string;
  status: string;
}

export function useSubscriptionPlans() {
  return useAppQuery<Array<Record<string, unknown>>>({
    queryKey: posQueryKeys.subscriptions.plans,
    endpoint: '/subscriptions/plans',
    policy: 'static',
    requireAuth: false,
  });
}

export function useMySubscription() {
  return useAppQuery<Record<string, unknown>>({
    queryKey: posQueryKeys.subscriptions.me,
    endpoint: '/subscriptions/me',
    policy: 'detail',
  });
}

export function useValidateCoupon() {
  return useAppMutation<
    Record<string, unknown>,
    { code: string; plan_price_id: string }
  >({
    endpoint: '/subscriptions/validate-coupon',
    method: 'POST',
    showErrorToast: true,
  });
}

export function useCheckoutSubscription() {
  return useAppMutation<SubscriptionCheckoutResponse, SubscriptionCheckoutPayload>({
    endpoint: '/subscriptions/checkout',
    method: 'POST',
    idempotent: true,
    invalidateKeys: [posQueryKeys.subscriptions.me],
    showErrorToast: true,
  });
}
