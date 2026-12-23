import { useCallback } from 'react';
import { Share, Platform } from 'react-native';
import { BRAND_CONFIG } from '@/core/config/brand';
import { logger } from '@/core/lib/logger';

export type ShareChannel = 'WhatsApp' | 'SMS' | 'Email' | 'General';

export interface ShareOptions {
  channel?: ShareChannel;
  message: string;
  title?: string;
  url?: string;
  dialogTitle?: string;
}

export const BAHIHISAB_WEBSITE_URL = BRAND_CONFIG.websiteUrl;
export const BAHIHISAB_OG_IMAGE_URL = `${BRAND_CONFIG.websiteUrl}/images/og/og-banner.webp`;
export const BAHIHISAB_PLAYSTORE_URL =
  `https://play.google.com/store/apps/details?id=${BRAND_CONFIG.baseBundleId}`;

export const BAHIHISAB_INVITE_MESSAGE = `Namaste! Try *${BRAND_CONFIG.name}* — ${BRAND_CONFIG.shortDescription}.

Download: ${BAHIHISAB_PLAYSTORE_URL}`;

export const shareContentAsync = async ({
  channel = 'General',
  message,
  title = `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
  url = BAHIHISAB_PLAYSTORE_URL,
  dialogTitle = `Share ${BRAND_CONFIG.name} via`,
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

export const shareAppInviteAsync = async (): Promise<boolean> => {
  return shareContentAsync({
    channel: 'General',
    message: BAHIHISAB_INVITE_MESSAGE,
    title: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
    url: BAHIHISAB_PLAYSTORE_URL,
    dialogTitle: `Invite shop owners to ${BRAND_CONFIG.name} via`,
  });
};

export const useShare = () => {
  const shareContent = useCallback(
    (options: ShareOptions) => shareContentAsync(options),
    []
  );
  const shareAppInvite = useCallback(() => shareAppInviteAsync(), []);

  return { shareContent, shareAppInvite };
};
