import { refreshAuthToken } from '@/core/lib/axios';
import { logger } from '@/core/lib/logger';

/**
 * Checks if the JWT token is expired or about to expire.
 * @param forceRefresh - If true, ignores expiration check and forces a token refresh (useful for cold boot).
 */
export const checkAndRefreshPreemptively = async (userToken: string | null, forceRefresh: boolean = false) => {
  if (!userToken) return;

  try {
    if (forceRefresh) {
      logger.info("🔄 Force refreshing token on cold boot to validate session...");
      await refreshAuthToken();
      return;
    }

    const payloadBase64 = userToken.split('.')[1];
    if (payloadBase64) {
      // Replace base64url characters with standard base64 characters
      let base64 = payloadBase64.replace(/-/g, '+').replace(/_/g, '/');
      
      // Pad with '=' so length is a multiple of 4
      while (base64.length % 4) {
        base64 += '=';
      }
      
      // Decode base64 to string
      const payloadString = atob(base64);
      const decoded = JSON.parse(payloadString);
      
      const currentTime = Math.floor(Date.now() / 1000);
      
      // If token expires in less than 60 seconds or is already expired
      if (decoded.exp && (decoded.exp - currentTime < 60)) {
        logger.info("⚠️ Token expiring soon, preemptively refreshing...");
        await refreshAuthToken();
      }
    }
  } catch (e) {
    logger.info("Failed to parse token for preemptive refresh:", e);
  }
};
