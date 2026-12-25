import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';
import LogoSVG from '@/assets/logo/logo.svg';
import { Text } from '@/components/ui/atoms/Text';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useTheme } from '@/core/hooks/useTheme';
import type { Invoice, Shop } from '@/types/pos';

interface SaleInvoiceBahiKhataViewProps {
  invoice: Invoice;
  shop?: Shop | null;
}

function fmtMoney(val?: string | number | null): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '₹0.00';
  return `₹${Math.abs(n).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const SaleInvoiceBahiKhataView: React.FC<SaleInvoiceBahiKhataViewProps> = ({
  invoice,
  shop,
}) => {
  const { colors, isDark } = useTheme();
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    setLogoError(false);
  }, [shop?.logo_url]);

  const cfg = shop?.invoice_config_json;
  const accentColor = cfg?.accent_color || colors.primary;
  const isKhata = (cfg?.template ?? 'bahikhata') === 'bahikhata';
  const showLogo = cfg?.show_logo !== false;
  const showGstin = cfg?.show_gstin !== false && Boolean(shop?.gstin);
  const showSmartQr = cfg?.show_smart_qr !== false;
  const showUpiQr = cfg?.show_upi_qr !== false && Boolean(invoice.upi_uri || shop?.upi_id);
  const hasCustomLogo = Boolean(shop?.logo_url) && !logoError;

  const paperBg = isDark ? colors.card : colors.white;
  const textPrimary = isDark ? colors.foreground : '#111827';
  const textMuted = colors.mutedForeground;
  const ruleColor = isDark ? colors.border : '#D1D5DB';
  const softTint = isDark ? 'rgba(255,255,255,0.04)' : '#F7F8FA';

  const billDate = invoice.created_at ? invoice.created_at.slice(0, 10) : '—';
  const discount = Number(invoice.discount_amount ?? 0);
  const tax = Number(invoice.tax_amount ?? 0);
  const paid = Number(invoice.paid_amount ?? 0);
  const due = Number(invoice.due_amount ?? 0);
  const smartQrValue =
    invoice.qr?.qr_content ||
    invoice.qr?.preview_url ||
    `${BRAND_CONFIG.invoicePreviewBaseUrl}/${invoice.id}`;

  const statusColor =
    invoice.payment_status === 'paid'
      ? colors.primary
      : invoice.payment_status === 'void'
        ? colors.errorDark
        : isDark
          ? colors.warning
          : colors.warningDark;
  const statusBg =
    invoice.payment_status === 'paid'
      ? colors.emeraldSoft
      : invoice.payment_status === 'void'
        ? colors.errorSoft
        : colors.warningSoft;

  const vehicleText = invoice.vehicle_info?.vehicle_number || invoice.vehicle_number;

  return (
    <View>
      {/* Top perforated punch edge */}
      {isKhata ? (
        <View className="flex-row items-center justify-between px-3 pb-1">
          {Array.from({ length: 14 }).map((_, i) => (
            <View
              key={i}
              style={{ backgroundColor: ruleColor }}
              className="h-1.5 w-1.5 rounded-full"
            />
          ))}
        </View>
      ) : null}

      <View
        style={{
          backgroundColor: paperBg,
          borderColor: accentColor,
          borderWidth: 1,
          borderLeftWidth: isKhata ? 5 : 1,
        }}
        className="overflow-hidden rounded-xl p-4">
        {/* Optional Auspicious Top Invocation */}
        {isKhata && cfg?.show_auspicious_header ? (
          <Text
            size="c1"
            className="mb-2 text-center font-bold"
            style={{ color: accentColor, letterSpacing: 0.4 }}>
            {cfg.auspicious_text || '॥ श्री गणेशाय नमः ॥'}
          </Text>
        ) : null}

        {/* Balanced 2-Column Billhead */}
        <View className="flex-row items-stretch justify-between gap-2.5">
          <View className="min-w-0 flex-1 justify-between pr-1">
            <View>
              <View
                style={{ backgroundColor: softTint }}
                className="mb-1 self-start rounded px-1.5 py-0.5">
                <Text
                  style={{
                    color: accentColor,
                    fontSize: 9.5,
                    fontWeight: '800',
                    fontVariant: ['tabular-nums'],
                    lineHeight: 13,
                  }}>
                  BILL #{invoice.invoice_number}
                </Text>
              </View>

              <View className="flex-row items-center gap-1.5">
                {showLogo ? (
                  <View className="h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white p-0.5">
                    {hasCustomLogo ? (
                      <Image
                        source={{ uri: shop!.logo_url as string }}
                        style={{ width: 24, height: 24, borderRadius: 4 }}
                        resizeMode="cover"
                        onError={() => setLogoError(true)}
                      />
                    ) : (
                      <LogoSVG width={20} height={20} />
                    )}
                  </View>
                ) : null}
                <Text
                  numberOfLines={1}
                  className="min-w-0 flex-1 uppercase"
                  style={{
                    color: isKhata ? accentColor : textPrimary,
                    fontSize: 15,
                    fontWeight: '800',
                    letterSpacing: 0.2,
                    lineHeight: 19,
                  }}>
                  {shop?.name || BRAND_CONFIG.name}
                </Text>
              </View>
            </View>

            <View className="mt-1 gap-0.5">
              {shop?.phone ? (
                <Text
                  numberOfLines={1}
                  style={{
                    color: textMuted,
                    fontSize: 10,
                    lineHeight: 13,
                    fontVariant: ['tabular-nums'],
                  }}>
                  Mob: {shop.phone}
                </Text>
              ) : null}
              {shop?.email ? (
                <Text numberOfLines={1} style={{ color: textMuted, fontSize: 10, lineHeight: 13 }}>
                  Email: {shop.email}
                </Text>
              ) : null}
              {showGstin && shop?.gstin ? (
                <Text
                  numberOfLines={1}
                  style={{
                    color: textMuted,
                    fontSize: 10,
                    lineHeight: 13,
                    fontVariant: ['tabular-nums'],
                  }}>
                  GSTIN: {shop.gstin}
                </Text>
              ) : null}
            </View>
          </View>

          <View className="shrink-0 items-end justify-between">
            <Text
              className="text-right font-bold"
              style={{
                color: textPrimary,
                fontSize: 10,
                lineHeight: 14,
                fontVariant: ['tabular-nums'],
              }}>
              Date: {billDate}
            </Text>
            {showSmartQr ? (
              <View className="mt-1 items-center rounded-md bg-white p-0.5">
                <QRCode
                  value={smartQrValue}
                  size={52}
                  color="#07382D"
                  backgroundColor="#FFFFFF"
                />
                <Text
                  className="mt-0.5 text-center font-bold"
                  style={{ color: colors.mutedForeground, fontSize: 7, lineHeight: 9 }}>
                  Bill QR
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Customer + Status Strip */}
        <View
          style={{
            borderTopColor: accentColor,
            borderBottomColor: accentColor,
            backgroundColor: softTint,
          }}
          className="my-2.5 flex-row items-center justify-between gap-2 border-y px-2 py-1.5">
          <Text size="c1" numberOfLines={1} className="flex-1" style={{ color: textPrimary }}>
            <Text size="c1" className="font-bold" style={{ color: textPrimary }}>
              {isKhata ? 'ग्राहक: ' : 'Customer: '}
            </Text>
            {invoice.customer_name || 'Walk-in'}
            {invoice.customer_phone ? ` • ${invoice.customer_phone}` : ''}
          </Text>
          <View
            style={{ backgroundColor: statusBg, borderColor: statusColor }}
            className="rounded border px-1.5 py-0.5">
            <Text
              style={{ color: statusColor, fontSize: 9, fontWeight: '800', letterSpacing: 0.4 }}>
              {invoice.payment_status.toUpperCase()}
            </Text>
          </View>
        </View>

        {vehicleText ? (
          <View style={{ backgroundColor: softTint }} className="-mt-1 mb-2 rounded-lg px-2 py-1">
            <Text size="c1" style={{ color: textMuted, fontVariant: ['tabular-nums'] }}>
              <Text size="c1" className="font-bold" style={{ color: textPrimary }}>
                Vehicle:{' '}
              </Text>
              {vehicleText}
              {invoice.vehicle_info?.odometer_km ? ` • ${invoice.vehicle_info.odometer_km} km` : ''}
            </Text>
          </View>
        ) : null}

        {/* Ruled Ledger Table */}
        <View style={{ borderBottomColor: accentColor }} className="flex-row border-b pb-1">
          <Text size="c1" className="flex-1 font-bold uppercase" style={{ color: accentColor }}>
            {isKhata ? 'विवरण / Item' : 'Item'}
          </Text>
          <Text
            size="c1"
            className="w-10 text-right font-bold uppercase"
            style={{ color: accentColor }}>
            Qty
          </Text>
          <Text
            size="c1"
            className="w-14 text-right font-bold uppercase"
            style={{ color: accentColor }}>
            Rate
          </Text>
          <Text
            size="c1"
            className="w-20 text-right font-bold uppercase"
            style={{ color: accentColor }}>
            Amt
          </Text>
        </View>

        {invoice.items.length === 0 ? (
          <Text size="c1" className="py-4 text-center" style={{ color: textMuted }}>
            No items recorded on this bill.
          </Text>
        ) : (
          invoice.items.map((row, idx) => (
            <View
              key={row.id || `${idx}`}
              style={{
                borderBottomColor: ruleColor,
                borderBottomWidth: idx < invoice.items.length - 1 ? 1 : 0,
                borderStyle: 'dashed',
              }}
              className="flex-row items-center py-1.5">
              <Text
                size="c1"
                numberOfLines={2}
                className="flex-1 pr-1"
                style={{ color: textPrimary }}>
                {isKhata ? `${idx + 1}. ` : ''}
                {row.name_snapshot}
              </Text>
              <Text
                size="c1"
                className="w-10 text-right"
                style={{ color: textMuted, fontVariant: ['tabular-nums'] }}>
                {Number(row.qty)}
              </Text>
              <Text
                size="c1"
                className="w-14 text-right"
                style={{ color: textMuted, fontVariant: ['tabular-nums'] }}>
                {Number(row.unit_price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </Text>
              <Text
                size="c1"
                className="w-20 text-right font-bold"
                style={{ color: textPrimary, fontVariant: ['tabular-nums'] }}>
                {fmtMoney(row.line_total)}
              </Text>
            </View>
          ))
        )}

        {/* Totals Breakdown */}
        <View
          style={{ borderTopColor: accentColor, borderBottomColor: accentColor }}
          className="mt-2 border-y py-2">
          {(discount > 0 || tax > 0) ? (
            <View className="mb-1.5 gap-0.5 border-b border-dashed border-border/70 pb-1.5">
              <View className="flex-row justify-between">
                <Text size="c1" style={{ color: textMuted }}>
                  Subtotal
                </Text>
                <Text
                  size="c1"
                  style={{ color: textPrimary, fontVariant: ['tabular-nums'] }}>
                  {fmtMoney(invoice.subtotal)}
                </Text>
              </View>
              {discount > 0 ? (
                <View className="flex-row justify-between">
                  <Text size="c1" style={{ color: textMuted }}>
                    Discount
                  </Text>
                  <Text
                    size="c1"
                    style={{ color: colors.primary, fontVariant: ['tabular-nums'] }}>
                    - {fmtMoney(discount)}
                  </Text>
                </View>
              ) : null}
              {tax > 0 ? (
                <View className="flex-row justify-between">
                  <Text size="c1" style={{ color: textMuted }}>
                    GST / Tax
                  </Text>
                  <Text
                    size="c1"
                    style={{ color: textPrimary, fontVariant: ['tabular-nums'] }}>
                    {fmtMoney(tax)}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <View className="flex-row items-center justify-between">
            <Text
              size="p2"
              className="font-bold"
              style={{ color: isKhata ? accentColor : textPrimary }}>
              {isKhata ? 'कुल योग / Total' : 'Total'}
            </Text>
            <Text
              size="s1"
              className="font-bold"
              style={{
                color: isKhata ? accentColor : textPrimary,
                fontVariant: ['tabular-nums'],
              }}>
              {fmtMoney(invoice.total_amount)}
            </Text>
          </View>

          {due > 0 ? (
            <View className="mt-1.5 gap-0.5 border-t border-dashed border-border/70 pt-1.5">
              <View className="flex-row justify-between">
                <Text size="c1" style={{ color: textMuted }}>
                  Paid ({invoice.payment_mode.toUpperCase()})
                </Text>
                <Text
                  size="c1"
                  className="font-bold"
                  style={{ color: colors.primary, fontVariant: ['tabular-nums'] }}>
                  {fmtMoney(paid)}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text size="c1" className="font-bold" style={{ color: statusColor }}>
                  Balance Due
                </Text>
                <Text
                  size="c1"
                  className="font-bold"
                  style={{ color: statusColor, fontVariant: ['tabular-nums'] }}>
                  {fmtMoney(due)}
                </Text>
              </View>
            </View>
          ) : (
            <Text size="c1" className="mt-1 text-right uppercase" style={{ color: textMuted }}>
              Paid via {invoice.payment_mode}
            </Text>
          )}
        </View>

        {/* UPI Payment QR */}
        {showUpiQr ? (
          <View className="mt-3 flex-row items-center justify-center gap-3 px-2 py-1">
            <View className="shrink-0 rounded-lg bg-white p-1">
              <QRCode
                value={invoice.upi_uri || `upi://pay?pa=${shop?.upi_id}&am=${invoice.total_amount}`}
                size={52}
                color={colors.secondary}
                backgroundColor="#FFFFFF"
              />
            </View>
            <View className="min-w-0 flex-1">
              <Text
                numberOfLines={1}
                style={{ color: textPrimary, fontSize: 12, fontWeight: '700', lineHeight: 16 }}>
                Scan to Pay via UPI
              </Text>
              {shop?.upi_id ? (
                <Text
                  numberOfLines={1}
                  style={{
                    color: textMuted,
                    fontSize: 10,
                    fontWeight: '600',
                    lineHeight: 14,
                    marginTop: 1,
                  }}>
                  UPI ID: {shop.upi_id}
                </Text>
              ) : null}
              <Text style={{ color: textMuted, fontSize: 9.5, lineHeight: 13, marginTop: 1 }}>
                GPay • PhonePe • Paytm
              </Text>
            </View>
          </View>
        ) : null}

        <Text size="c1" className="mt-3 text-center font-semibold" style={{ color: textMuted }}>
          {cfg?.footer_note || 'Thank you! Visit again.'}
        </Text>
        {shop?.address ? (
          <Text size="c1" className="mt-0.5 text-center" style={{ color: textMuted }}>
            {shop.address}
          </Text>
        ) : null}

        {isKhata ? (
          <View className="mt-3 flex-row items-center justify-center gap-1.5 opacity-70">
            <Ionicons name="cut-outline" size={13} color={accentColor} />
            <Text size="c1" style={{ color: accentColor, letterSpacing: 1.5 }}>
              - - - - - - - - - - - - -
            </Text>
          </View>
        ) : null}

        {/* Full-Width Brand Strip */}
        <View
          style={{
            backgroundColor: softTint,
            marginHorizontal: -16,
            marginBottom: -16,
            marginTop: 12,
          }}
          className="flex-row items-center justify-center gap-1.5 py-2.5">
          <Text style={{ color: textMuted, fontSize: 8.5, fontWeight: '600', letterSpacing: 1.2 }}>
            POWERED BY
          </Text>
          <LogoSVG width={15} height={15} />
          <Text style={{ fontSize: 12, fontWeight: '800', letterSpacing: -0.2 }}>
            <Text style={{ color: isDark ? '#FFFFFF' : '#07382D', fontSize: 12, fontWeight: '800' }}>
              Bahi
            </Text>
            <Text style={{ color: '#00AF66', fontSize: 12, fontWeight: '800' }}>Hisab</Text>
          </Text>
        </View>
      </View>
    </View>
  );
};
