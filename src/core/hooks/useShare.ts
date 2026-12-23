import { Share, Platform } from 'react-native';
import { logger } from '@/core/lib/logger';

export type ShareChannel = 'WhatsApp' | 'SMS' | 'Email' | 'General';

export interface ShareOptions {
  channel?: ShareChannel;
  message: string;
  title?: string;
  url?: string;
  dialogTitle?: string;
}

export const BAHIPEN_WEBSITE_URL = 'https://bahipen.com';
export const BAHIPEN_OG_IMAGE_URL = 'https://bahipen.com/images/og/og-banner.webp';
export const BAHIPEN_PLAYSTORE_URL =
  'https://play.google.com/store/apps/details?id=com.bahipen';

export const BAHIPEN_INVITE_MESSAGE = `Hey! 👋 Check out *BahiPen* — your smart Bahi-Khata & daily money app for personal finances, group splits, and friend len-den! 💸✨

📲 *Download App:*
👉 ${BAHIPEN_PLAYSTORE_URL}

⚡ *Master Your Money in 4 Pillars:*
💰 *Income:* Track salary & cash inflow
🛒 *Expenses:* Log daily spends & split group bills
📈 *Investments:* Track SIPs, savings & wealth growth
🤝 *Settlements (Len-Den):* Manage friend udhar & settle balances in 1 tap

30 seconds a day for complete financial clarity! 🚀`;

import { useCallback } from 'react';

/**
 * Enterprise Native Sharing Service
 * Triggers React Native's native OS share sheet (WhatsApp, Instagram, Telegram, SMS, Mail, etc.)
 * with BahiPen Play Store app link. Can be used anywhere (inside or outside React components).
 */
export const shareContentAsync = async ({
  channel = 'General',
  message,
  title = 'BahiPen — Expense Tracker & Digital Bahi-Khata',
  url = BAHIPEN_PLAYSTORE_URL,
  dialogTitle = 'Share BahiPen via',
}: ShareOptions): Promise<boolean> => {
  try {
    const formattedMessage =
      Platform.OS === 'android' && url && !message.includes(url)
        ? `${message}\n\n${url}`
        : message;

    const result = await Share.share(
      {
        message: formattedMessage,
        title,
        url,
      },
      {
        dialogTitle: dialogTitle ?? title,
      }
    );

    return result.action !== Share.dismissedAction;
  } catch (error) {
    logger.warn(`[useShare] Failed to share via ${channel}:`, error);
    return false;
  }
};

/**
 * Share BahiPen's 4-Pillar invitation across social channels
 */
export const shareAppInviteAsync = async (): Promise<boolean> => {
  return shareContentAsync({
    channel: 'General',
    message: BAHIPEN_INVITE_MESSAGE,
    title: 'BahiPen — Expense Tracker & Digital Bahi-Khata',
    url: BAHIPEN_PLAYSTORE_URL,
    dialogTitle: 'Invite Friends to BahiPen via',
  });
};

/**
 * React hook wrapper for sharing, providing memoized callbacks for components.
 */
export const useShare = () => {
  const shareContent = useCallback(
    (options: ShareOptions) => shareContentAsync(options),
    []
  );
  const shareAppInvite = useCallback(() => shareAppInviteAsync(), []);

  return { shareContent, shareAppInvite };
};
