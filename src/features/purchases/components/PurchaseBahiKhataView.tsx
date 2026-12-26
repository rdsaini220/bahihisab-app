import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LogoSVG from '@/assets/logo/logo.svg';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import type { Purchase } from '@/types/pos';

interface PurchaseBahiKhataViewProps {
  purchase: Purchase;
  shopName?: string | null;
}

function fmtMoney(val?: string | number | null): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '₹0.00';
  return `₹${Math.abs(n).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const PurchaseBahiKhataView: React.FC<PurchaseBahiKhataViewProps> = ({
  purchase,
  shopName,
}) => {
  const { colors, isDark } = useTheme();
  const effectiveShopName = purchase.shop_snapshot?.name || shopName || 'My Shop';
  const isReturn = purchase.doc_type === 'purchase_return';
  const due = Number(purchase.due_amount ?? 0);
  const paid = Number(purchase.paid_amount ?? 0);
  const isPaid = purchase.payment_status === 'paid' || (!isReturn && due <= 0 && paid > 0);
  const isPartial = !isReturn && !isPaid && paid > 0 && due > 0;
  const isConfirmed = purchase.ocr_status === 'confirmed';

  // Theme-aligned inward voucher palette (deep forest/slate for Purchase,
  // semantic error for Purchase Return) — clearly distinct from Sale's bright emerald bill
  // while staying 100% cohesive with the BahiHisab brand theme.
  const accentColor = isReturn ? colors.errorDark : isDark ? '#F9FAFB' : colors.secondary;
  const accentSoft = isReturn ? colors.errorSoft : isDark ? colors.muted : '#F1F5F3';
  const paperBg = isDark ? colors.card : colors.white;
  const textPrimary = isDark ? colors.foreground : '#111827';
  const textMuted = colors.mutedForeground;
  const ruleColor = isDark ? colors.border : '#D1D5DB';
  const softTint = isDark ? 'rgba(255,255,255,0.05)' : '#F7F8FA';
  const headerStripBg = isDark ? 'rgba(255,255,255,0.10)' : '#F1F5F9';

  const statusLabel = isReturn
    ? 'RETURN'
    : isPaid
      ? 'PAID'
      : isPartial
        ? 'PARTIAL'
        : 'UNPAID';
  const statusColor = isReturn
    ? colors.errorDark
    : isPaid
      ? colors.primary
      : isDark
        ? colors.warning
        : colors.warningDark;
  const statusBg = isReturn ? colors.errorSoft : isPaid ? colors.emeraldSoft : colors.warningSoft;

  const billDate = purchase.invoice_date || purchase.created_at?.slice(0, 10) || '—';
  const billNo = purchase.invoice_no || purchase.id.slice(0, 8).toUpperCase();
  const items = purchase.items ?? [];

  return (
    <View>
      {/* Subtle zig-zag / perforated top edge matching Bahi-Khata style */}
      <View className="flex-row items-center justify-between px-3 pb-1">
        {Array.from({ length: 14 }).map((_, i) => (
          <View
            key={i}
            style={{ backgroundColor: ruleColor }}
            className="h-1.5 w-1.5 rounded-full"
          />
        ))}
      </View>

        <View
          style={{
            backgroundColor: paperBg,
            borderColor: isReturn ? colors.errorDark : isDark ? colors.border : colors.secondary,
            borderWidth: 1,
            borderTopWidth: 4,
          }}
          className="overflow-hidden rounded-xl p-4">
        {/* Top Voucher Banner (distinguishes Inward Purchase from Sale Bill) */}
        <View
          style={{ backgroundColor: accentSoft }}
          className="mb-3 flex-row items-center justify-between rounded-lg px-2.5 py-1.5">
          <View className="flex-row items-center gap-1.5">
            <Ionicons
              name={isReturn ? 'return-up-back-outline' : 'arrow-down-circle-outline'}
              size={14}
              color={accentColor}
            />
            <Text
              style={{ color: accentColor, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 }}>
              {isReturn ? 'PURCHASE RETURN • वापसी पर्ची' : 'PURCHASE VOUCHER • खरीद पर्ची'}
            </Text>
          </View>
          <View
            style={{ borderColor: accentColor }}
            className="rounded border px-1.5 py-0.5">
            <Text
              style={{
                color: accentColor,
                fontSize: 8.5,
                fontWeight: '800',
                letterSpacing: 0.4,
              }}>
              {isConfirmed ? 'STOCK IN' : purchase.ocr_status.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* 2-Column Billhead: LEFT = Supplier (From) | RIGHT = Date + Payment Stamp */}
        <View className="flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1 pr-1">
            <Text
              style={{
                color: textMuted,
                fontSize: 9,
                fontWeight: '700',
                letterSpacing: 0.5,
              }}>
              FROM SUPPLIER / विक्रेता
            </Text>
            <Text
              numberOfLines={2}
              style={{
                color: accentColor,
                fontSize: 16,
                fontWeight: '800',
                lineHeight: 20,
                marginTop: 2,
              }}>
              {purchase.supplier_name || 'Supplier Bill'}
            </Text>
            <View className="mt-1 gap-0.5">
              {purchase.supplier_phone ? (
                <Text
                  style={{
                    color: textMuted,
                    fontSize: 10.5,
                    fontVariant: ['tabular-nums'],
                  }}>
                  Mob: {purchase.supplier_phone}
                </Text>
              ) : null}
              {purchase.supplier_gstin ? (
                <Text
                  style={{
                    color: textMuted,
                    fontSize: 10.5,
                    fontVariant: ['tabular-nums'],
                  }}>
                  GSTIN: {purchase.supplier_gstin}
                </Text>
              ) : null}
            </View>
          </View>

          <View className="shrink-0 items-end">
            <View
              style={{ backgroundColor: softTint }}
              className="rounded px-2 py-0.5">
              <Text
                style={{
                  color: accentColor,
                  fontSize: 9.5,
                  fontWeight: '800',
                  fontVariant: ['tabular-nums'],
                }}>
                #{billNo}
              </Text>
            </View>
            <Text
              style={{
                color: textPrimary,
                fontSize: 10.5,
                fontWeight: '700',
                marginTop: 5,
                fontVariant: ['tabular-nums'],
              }}>
              Date: {billDate}
            </Text>
            <View
              style={{ borderColor: statusColor, backgroundColor: statusBg }}
              className="mt-2 rounded-md border px-2 py-0.5">
              <Text
                style={{
                  color: statusColor,
                  fontSize: 10,
                  fontWeight: '800',
                  letterSpacing: 0.6,
                }}>
                {statusLabel}
              </Text>
            </View>
          </View>
        </View>

        {/* Billed To (Our Shop) Strip */}
        <View
          style={{
            borderTopColor: accentColor,
            borderBottomColor: accentColor,
            backgroundColor: softTint,
          }}
          className="my-3 flex-row items-center justify-between gap-2 border-y px-2.5 py-1.5">
          <Text size="c1" numberOfLines={1} className="flex-1" style={{ color: textPrimary }}>
            <Text size="c1" className="font-bold" style={{ color: textPrimary }}>
              Billed To:{' '}
            </Text>
            {effectiveShopName}
          </Text>
          <Text size="c1" className="font-semibold" style={{ color: textMuted }}>
            {items.length} item(s)
          </Text>
        </View>

        {/* Ruled Inward Items Table */}
        <View
          style={{ backgroundColor: headerStripBg, borderBottomColor: accentColor }}
          className="flex-row items-center rounded-t-md border-b px-2 py-1.5">
          <Text size="c1" className="flex-1 font-bold uppercase" style={{ color: accentColor }}>
            विवरण / Item
          </Text>
          <Text
            size="c1"
            className="w-10 text-right font-bold uppercase"
            style={{ color: accentColor }}>
            Qty
          </Text>
          <Text
            size="c1"
            className="w-16 text-right font-bold uppercase"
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

        {items.length === 0 ? (
          <View className="items-center py-5">
            <Text size="c1" style={{ color: textMuted }}>
              No line items recorded on this voucher.
            </Text>
          </View>
        ) : (
          items.map((row, idx) => (
            <View
              key={row.id || `${idx}`}
              style={{
                borderBottomColor: ruleColor,
                borderBottomWidth: idx < items.length - 1 ? 1 : 0,
                borderStyle: 'dashed',
              }}
              className="flex-row items-start px-2 py-2">
              <View className="min-w-0 flex-1 pr-2">
                <Text size="c1" className="font-semibold" style={{ color: textPrimary }}>
                  {idx + 1}. {row.name_extracted}
                </Text>
                {(row.batch_number || row.expiry_date) ? (
                  <Text
                    style={{
                      color: textMuted,
                      fontSize: 9.5,
                      marginTop: 1,
                      fontVariant: ['tabular-nums'],
                    }}>
                    {row.batch_number ? `Batch: ${row.batch_number}` : ''}
                    {row.batch_number && row.expiry_date ? ' • ' : ''}
                    {row.expiry_date ? `Exp: ${row.expiry_date}` : ''}
                  </Text>
                ) : null}
              </View>
              <Text
                size="c1"
                className="w-10 text-right"
                style={{ color: textMuted, fontVariant: ['tabular-nums'] }}>
                {Number(row.qty)}
              </Text>
              <Text
                size="c1"
                className="w-16 text-right"
                style={{ color: textMuted, fontVariant: ['tabular-nums'] }}>
                {Number(row.purchase_price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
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

        {/* Grand Total Band */}
        <View
          style={{ borderTopColor: accentColor, borderBottomColor: accentColor }}
          className="mt-2 border-y py-2.5">
          <View className="flex-row items-center justify-between">
            <Text size="p2" className="font-bold" style={{ color: accentColor }}>
              {isReturn ? 'कुल वापसी / Return Total' : 'कुल खरीद / Bill Total'}
            </Text>
            <Text
              size="s1"
              className="font-bold"
              style={{ color: accentColor, fontVariant: ['tabular-nums'] }}>
              {fmtMoney(purchase.total_amount)}
            </Text>
          </View>

          {!isReturn ? (
            <View className="mt-2 gap-1 border-t border-dashed border-border/70 pt-2">
              <View className="flex-row items-center justify-between">
                <Text size="c1" style={{ color: textMuted }}>
                  Paid Amount (जमा)
                </Text>
                <Text
                  size="c1"
                  className="font-bold"
                  style={{ color: colors.primary, fontVariant: ['tabular-nums'] }}>
                  {fmtMoney(paid)}
                </Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text
                  size="c1"
                  className="font-bold"
                  style={{ color: due > 0 ? statusColor : textMuted }}>
                  {due > 0 ? 'Balance Due (देना बाकी)' : 'Balance Due'}
                </Text>
                <Text
                  size="p2"
                  className="font-bold"
                  style={{ color: due > 0 ? statusColor : textMuted, fontVariant: ['tabular-nums'] }}>
                  {fmtMoney(due)}
                </Text>
              </View>
              {purchase.planned_pay_date && due > 0 ? (
                <View className="mt-0.5 flex-row items-center justify-between">
                  <Text size="c1" style={{ color: textMuted }}>
                    Planned Payment Date
                  </Text>
                  <Text
                    size="c1"
                    className="font-semibold"
                    style={{ color: statusColor, fontVariant: ['tabular-nums'] }}>
                    {purchase.planned_pay_date}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>

        {/* Bottom Voucher Sign-off */}
        <View className="mt-3 flex-row items-center justify-between px-1">
          <Text size="c1" style={{ color: textMuted }}>
            Received: <Text size="c1" className="font-semibold" style={{ color: textPrimary }}>{effectiveShopName}</Text>
          </Text>
          <Text size="c1" style={{ color: textMuted }}>
            Inward Record
          </Text>
        </View>

        {/* Tear-off cut line */}
        <View className="mt-3 flex-row items-center justify-center gap-1.5 opacity-60">
          <Ionicons name="cut-outline" size={13} color={accentColor} />
          <Text size="c1" style={{ color: accentColor, letterSpacing: 1.5 }}>
            - - - - - - - - - - - - -
          </Text>
        </View>

        {/* Subtle Brand Strip */}
        <View
          style={{
            backgroundColor: softTint,
            marginHorizontal: -16,
            marginBottom: -16,
            marginTop: 12,
          }}
          className="flex-row items-center justify-center gap-1.5 py-2.5">
          <Text style={{ color: textMuted, fontSize: 8.5, fontWeight: '600', letterSpacing: 1.2 }}>
            RECORDED ON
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
