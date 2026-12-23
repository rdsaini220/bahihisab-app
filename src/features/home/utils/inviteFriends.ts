import {
  shareAppInviteAsync,
  BAHIPEN_PLAYSTORE_URL,
  BAHIPEN_INVITE_MESSAGE,
} from '@/core/hooks/useShare';

export { BAHIPEN_PLAYSTORE_URL, BAHIPEN_INVITE_MESSAGE };

/**
 * Universal Native Social Share Intent
 * Triggers the native system share sheet (WhatsApp, Instagram, Telegram, SMS, etc.)
 * with the BahiPen app logo and rich Play Store card.
 */
export const handleInviteFriends = async (): Promise<void> => {
  await shareAppInviteAsync();
};

// Backward-compatible alias
export const handleInviteFriendsViaWhatsApp = handleInviteFriends;
