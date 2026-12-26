import { create } from 'zustand';

const UPGRADE_ERROR_CODES = new Set([
  'UPGRADE_REQUIRED',
  'PLAN_LIMIT_REACHED',
  'QUOTA_EXHAUSTED',
  'FEATURE_NOT_IN_PLAN',
  'SUBSCRIPTION_REQUIRED',
]);

interface UpgradeErrorCheck {
  isUpgrade: boolean;
  code?: string;
  message?: string;
}

/**
 * Globally detects plan/quota errors returned by the backend API.
 * Works for both raw AxiosErrors and rethrown Error objects carrying `response` / `code`.
 */
export function isUpgradeRequiredError(error: unknown): UpgradeErrorCheck {
  const err = error as {
    code?: string;
    message?: string;
    response?: {
      status?: number;
      data?: { code?: string; error_code?: string; message?: string; detail?: string };
    };
  };

  const rawCode =
    err?.response?.data?.code ??
    err?.response?.data?.error_code ??
    (typeof err?.code === 'string' ? err.code : undefined);
  const normalizedCode = rawCode?.toUpperCase();

  const message =
    err?.response?.data?.message ??
    err?.response?.data?.detail ??
    err?.message;

  if (normalizedCode && UPGRADE_ERROR_CODES.has(normalizedCode)) {
    return { isUpgrade: true, code: normalizedCode, message };
  }

  if (
    typeof message === 'string' &&
    /current plan does not include|quota is exhausted|upgrade required|plan limit reached|upgrade your plan/i.test(
      message
    )
  ) {
    return { isUpgrade: true, code: normalizedCode ?? 'UPGRADE_REQUIRED', message };
  }

  return { isUpgrade: false, code: normalizedCode, message };
}

interface UpgradePromptState {
  visible: boolean;
  message: string;
  code?: string;
  open: (message?: string, code?: string) => void;
  close: () => void;
}

export const useUpgradePromptStore = create<UpgradePromptState>((set) => ({
  visible: false,
  message: 'Your current plan does not include this feature or quota is exhausted.',
  code: undefined,
  open: (message, code) =>
    set({
      visible: true,
      message:
        message?.trim() ||
        'Your current plan does not include this feature or quota is exhausted.',
      code,
    }),
  close: () => set({ visible: false, code: undefined }),
}));
