import { posQueryKeys } from '@/core/constants/posQueryKeys';
import { useAppMutation, useAppQuery } from '@/core/hooks/useAppQuery';
import type {
  PartyCreatePayload,
  PartyDetailResponse,
  PartyItem,
  PartyListResponse,
  PartyStatementResponse,
  PaymentRecordCreatePayload,
  PaymentRecordResponse,
} from '../types';

export interface PartiesQueryParams {
  type?: 'customer' | 'supplier' | 'all';
  due_today?: boolean;
  search?: string;
}

export function useParties(params: PartiesQueryParams = {}) {
  const queryParams: Record<string, string | boolean> = {};
  if (params.type) queryParams.type = params.type;
  if (params.due_today) queryParams.due_today = true;
  if (params.search?.trim()) queryParams.search = params.search.trim();

  return useAppQuery<PartyListResponse>({
    queryKey: posQueryKeys.parties.list(queryParams),
    endpoint: '/parties',
    apiOptions: { params: queryParams },
    policy: 'realtime',
  });
}

export function usePartyDetail(partyId?: string) {
  return useAppQuery<PartyDetailResponse>({
    queryKey: posQueryKeys.parties.detail(partyId ?? ''),
    endpoint: `/parties/${partyId}`,
    queryOptions: { enabled: Boolean(partyId) },
    policy: 'realtime',
  });
}

export function usePartyStatement(partyId?: string, enabled = false) {
  return useAppQuery<PartyStatementResponse>({
    queryKey: posQueryKeys.parties.statement(partyId ?? ''),
    endpoint: `/parties/${partyId}/statement`,
    queryOptions: { enabled: Boolean(partyId) && enabled },
    policy: 'realtime',
  });
}

export function useCreateParty() {
  return useAppMutation<PartyItem, PartyCreatePayload>({
    endpoint: '/parties',
    method: 'POST',
    invalidateKeys: [posQueryKeys.parties.all],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Party added',
  });
}

export function useRecordPartyPayment(partyId: string) {
  return useAppMutation<PaymentRecordResponse, PaymentRecordCreatePayload>({
    endpoint: `/parties/${partyId}/payments`,
    method: 'POST',
    idempotent: true,
    invalidateKeys: [
      posQueryKeys.parties.all,
      posQueryKeys.parties.detail(partyId),
      posQueryKeys.parties.statement(partyId),
      posQueryKeys.invoices.all,
      posQueryKeys.purchases.all,
      posQueryKeys.galla.today,
      ['pos', 'reports'],
    ],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Payment recorded',
  });
}

export interface PartyPromisePayload {
  invoice_id?: string | null;
  purchase_id?: string | null;
  promised_date?: string | null;
  planned_pay_date?: string | null;
  followup_note?: string | null;
}

export function useUpdatePartyPromise(partyId: string) {
  return useAppMutation<PartyItem, PartyPromisePayload>({
    endpoint: `/parties/${partyId}/promise`,
    method: 'POST',
    invalidateKeys: [posQueryKeys.parties.all, posQueryKeys.parties.detail(partyId)],
    showSuccessToast: true,
    showErrorToast: true,
    successMessage: 'Promise date updated',
  });
}
