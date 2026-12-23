import { useAppMutation } from '@/core/hooks/useAppQuery';

// -----------------------------------------------------------------
// Types
// -----------------------------------------------------------------
interface UpdateFCMTokenPayload {
    fcm_token: string;
}

interface FCMTokenResponse {
    ok: boolean;
    message: string;
}

// -----------------------------------------------------------------
// Hook 1: POST /users/me/fcm-token
// App open hone par ya login ke baad token backend me save karo
// -----------------------------------------------------------------
export function useUpdateFCMToken() {
    return useAppMutation<FCMTokenResponse, UpdateFCMTokenPayload>({
        endpoint: '/users/me/fcm-token',
        method: 'POST',
        // Silent mutation — no toast (background operation hai)
        showErrorToast: false,
        showSuccessToast: false,
    });
}

// -----------------------------------------------------------------
// Hook 2: DELETE /users/me/fcm-token
// Logout ke baad token clear karo
// -----------------------------------------------------------------
export function useClearFCMToken() {
    return useAppMutation<FCMTokenResponse, void>({
        endpoint: '/users/me/fcm-token',
        method: 'DELETE',
        showErrorToast: false,
        showSuccessToast: false,
    });
}
