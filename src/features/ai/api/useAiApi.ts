import { useAppMutation, useAppInfiniteQuery } from '@/core/hooks/useAppQuery';
import { queryKeys } from '@/core/constants/queryKeys';
import { SendMessageRequest } from '../types';

export const useSendMessage = () => {
  return useAppMutation<any, SendMessageRequest>({
    endpoint: '/ai/chat',
    method: 'POST',
    showErrorToast: true,
  });
};

export const useGetAiSessions = (limit: number = 50) => {
  return useAppInfiniteQuery<any>({
    queryKey: queryKeys.ai.sessions(limit),
    endpoint: '/ai/sessions',
    limit,
    policy: 'list',
  });
};

export const useGetSessionMessages = (sessionId: string | null) => {
  return useAppInfiniteQuery<any>({
    queryKey: queryKeys.ai.messages(sessionId || ''),
    endpoint: `/ai/sessions/${sessionId}/messages`,
    limit: 50,
    policy: 'realtime',
    queryOptions: { enabled: !!sessionId },
  });
};
