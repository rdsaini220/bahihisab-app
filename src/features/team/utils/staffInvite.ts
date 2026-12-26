import { Linking, Share } from 'react-native';
import { BRAND_CONFIG } from '@/core/config/brand';
import { normalizeLocale, type AppLocale } from '@/core/i18n/config';
import { useShopStore } from '@/core/store/shop.store';
import type { ShopRole } from '@/types/pos';

const ROLE_LABELS: Record<ShopRole, string> = {
  owner: 'Owner',
  manager: 'Manager',
  cashier: 'Cashier',
  stock_manager: 'Stock Manager',
  accountant: 'Accountant',
};

export interface StaffInviteParams {
  staffName: string;
  staffPhone: string;
  shopName: string;
  role: ShopRole;
  locale?: AppLocale;
}

export function buildStaffInviteMessage({
  staffName,
  staffPhone,
  shopName,
  role,
  locale,
}: StaffInviteParams): string {
  const activeLocale = normalizeLocale(locale ?? useShopStore.getState().locale);
  const roleLabel = ROLE_LABELS[role] ?? role;
  const cleanPhone = staffPhone.trim();

  if (activeLocale === 'en') {
    return [
      `Hello ${staffName}!`,
      `You have been added to *${shopName}* as *${roleLabel}* on ${BRAND_CONFIG.name}.`,
      '',
      `📲 Download the app: ${BRAND_CONFIG.downloadUrl}`,
      `🔐 Login mobile number: ${cleanPhone} (sign in with OTP)`,
      '',
      `— ${shopName} (${BRAND_CONFIG.name})`,
    ].join('\n');
  }

  if (activeLocale === 'hi') {
    return [
      `नमस्ते ${staffName} जी! 🙏`,
      `आपको *${shopName}* में *${roleLabel}* के रूप में ${BRAND_CONFIG.name} पर जोड़ा गया है।`,
      '',
      `📲 ऐप डाउनलोड करें: ${BRAND_CONFIG.downloadUrl}`,
      `🔐 लॉगिन मोबाइल नंबर: ${cleanPhone} (OTP से लॉगिन करें)`,
      '',
      `— ${shopName} (${BRAND_CONFIG.name})`,
    ].join('\n');
  }

  // Default: hi-Latn (Hinglish)
  return [
    `Namaste ${staffName} ji! 🙏`,
    `Aapko *${shopName}* mein *${roleLabel}* ke roop mein ${BRAND_CONFIG.name} par add kiya gaya hai.`,
    '',
    `📲 App download karein: ${BRAND_CONFIG.downloadUrl}`,
    `🔐 Login mobile number: ${cleanPhone} (OTP se login karein)`,
    '',
    `— ${shopName} (${BRAND_CONFIG.name})`,
  ].join('\n');
}

export async function openStaffWhatsAppInvite(params: StaffInviteParams): Promise<void> {
  const digits = params.staffPhone.replace(/\D/g, '').slice(-10);
  const message = buildStaffInviteMessage(params);
  const waUrl = `https://wa.me/91${digits}?text=${encodeURIComponent(message)}`;

  try {
    const canOpen = await Linking.canOpenURL(waUrl);
    if (canOpen) {
      await Linking.openURL(waUrl);
      return;
    }
  } catch {
    // Fallback to native Share sheet below
  }
  await Share.share({ message });
}

export async function shareStaffInviteText(params: StaffInviteParams): Promise<void> {
  const message = buildStaffInviteMessage(params);
  await Share.share({ message });
}
