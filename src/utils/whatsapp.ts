import { Linking } from 'react-native';
import { toast } from '@/components/primitives/toast';
import { BRAND_CONFIG } from '@/core/config/brand';
import type { Invoice, Shop } from '@/types/pos';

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

export function buildInvoiceShareText(invoice: Invoice, shop?: Shop | null): string {
  const cfg = shop?.invoice_config_json;
  const shopName = shop?.name || BRAND_CONFIG.name;
  const isKhata = (cfg?.template ?? 'bahikhata') === 'bahikhata';
  const showAuspicious = isKhata && cfg?.show_auspicious_header !== false;
  const showCustPhone = cfg?.show_customer_phone !== false;
  const footerNote =
    cfg?.footer_note || cfg?.footer_message || 'Thank you! Visit again.';
  const billDate = invoice.created_at ? invoice.created_at.slice(0, 10) : '';
  const total = Number(invoice.total_amount ?? 0);
  const paid = Number(invoice.paid_amount ?? 0);
  const due = Number(invoice.due_amount ?? 0);
  const discount = Number(invoice.discount_amount ?? 0);
  const tax = Number(invoice.tax_amount ?? 0);
  const fmt = (n: number) =>
    `₹${Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const lines: string[] = [];
  if (showAuspicious) {
    lines.push(cfg?.auspicious_text?.trim() || '॥ श्री गणेशाय नमः ॥');
  }
  lines.push(`*${shopName}*`);
  if (shop?.phone) lines.push(`Mob: ${shop.phone}`);
  lines.push('------------------------');
  lines.push(`*Bill #${invoice.invoice_number}*${billDate ? ` • ${billDate}` : ''}`);
  lines.push(`Status: *${invoice.payment_status.toUpperCase()}* (${invoice.payment_mode.toUpperCase()})`);
  if (invoice.customer_name) {
    const ph = showCustPhone && invoice.customer_phone ? ` • ${invoice.customer_phone}` : '';
    lines.push(`Customer: ${invoice.customer_name}${ph}`);
  }
  const vehicle = invoice.vehicle_info?.vehicle_number || invoice.vehicle_number;
  if (vehicle) {
    lines.push(`Vehicle: ${vehicle}`);
  }

  if (invoice.items.length > 0) {
    lines.push('------------------------');
    invoice.items.forEach((it, idx) => {
      lines.push(
        `${idx + 1}. ${it.name_snapshot} (${Number(it.qty)} × ₹${Number(it.unit_price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}) = *${fmt(Number(it.line_total))}*`
      );
    });
  }

  lines.push('------------------------');
  if (discount > 0) lines.push(`Discount: - ${fmt(discount)}`);
  if (tax > 0) lines.push(`GST / Tax: ${fmt(tax)}`);
  lines.push(`*TOTAL: ${fmt(total)}*`);
  if (due > 0) {
    lines.push(`Paid: ${fmt(paid)}`);
    lines.push(`*Balance Due: ${fmt(due)}*`);
    if (shop?.upi_id) lines.push(`Pay via UPI: ${shop.upi_id}`);
  }

  const link = invoice.qr?.preview_url || `${BRAND_CONFIG.invoicePreviewBaseUrl}/${invoice.id}`;
  lines.push('');
  lines.push(`Digital Bill: ${link}`);
  lines.push(footerNote);
  lines.push(`_Powered by ${BRAND_CONFIG.name}_`);
  return lines.join('\n');
}
