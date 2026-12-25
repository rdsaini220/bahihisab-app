import { Linking } from 'react-native';
import { toast } from '@/components/primitives/toast';

function sanitizeIndianPhone(phone?: string | null): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export async function openPhoneCall(phone?: string | null): Promise<void> {
  const digits = (phone ?? '').replace(/[^\d+]/g, '');
  if (!digits) {
    toast.info('No phone number saved for this party.');
    return;
  }
  try {
    await Linking.openURL(`tel:${digits}`);
  } catch {
    toast.error('Unable to open phone dialer.');
  }
}

export async function openWhatsAppMessage(
  phone: string | null | undefined,
  message: string
): Promise<void> {
  const cleanPhone = sanitizeIndianPhone(phone);
  const encoded = encodeURIComponent(message);
  const url = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
  try {
    await Linking.openURL(url);
  } catch {
    toast.error('WhatsApp is not available on this device.');
  }
}

export function buildUdharReminderText(params: {
  shopName: string;
  partyName: string;
  amountDue: number;
  promisedDate?: string | null;
  upiId?: string | null;
}): string {
  const dueStr = params.amountDue.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  });
  const lines = [
    `Namaste ${params.partyName} ji,`,
    `Friendly reminder from *${params.shopName}*:`,
    `Pending balance: *₹${dueStr}*`,
  ];
  if (params.promisedDate) {
    lines.push(`Due / Promised Date: ${params.promisedDate}`);
  }
  if (params.upiId) {
    lines.push(`Pay via UPI: ${params.upiId}`);
  }
  lines.push('Thank you!');
  return lines.join('\n');
}

export function buildPaymentReceiptText(params: {
  shopName: string;
  partyName: string;
  paidAmount: number;
  remainingDue: number;
  paymentMode: string;
  direction: 'in' | 'out';
  nextPromiseDate?: string | null;
}): string {
  const paidStr = params.paidAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const remStr = params.remainingDue.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const action = params.direction === 'in' ? 'Payment Received' : 'Payment Sent';
  const lines = [
    `*${params.shopName}* — ${action}`,
    `Party: ${params.partyName}`,
    `Amount: *₹${paidStr}* (${params.paymentMode.toUpperCase()})`,
    `Remaining Balance: *₹${remStr}*`,
  ];
  if (params.nextPromiseDate && params.remainingDue > 0) {
    lines.push(`Next Date: ${params.nextPromiseDate}`);
  }
  lines.push('Sent via BahiHisab');
  return lines.join('\n');
}
