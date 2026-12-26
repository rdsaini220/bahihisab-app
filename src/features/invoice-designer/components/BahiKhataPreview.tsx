import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';
import LogoSVG from '@/assets/logo/logo.svg';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import type { BusinessType, InvoiceTemplateType } from '@/types/pos';

interface BahiKhataPreviewProps {
  businessType?: BusinessType;
  shopName: string;
  shopLogoUrl?: string | null;
  shopGstin?: string | null;
  shopPhone?: string | null;
  shopEmail?: string | null;
  shopUpiId?: string | null;
  shopAddress?: string | null;
  template: InvoiceTemplateType;
  accentColor: string;
  showAuspicious: boolean;
  auspiciousText: string;
  showLogo: boolean;
  showGstin: boolean;
  showCustomerPhone: boolean;
  showSmartQr: boolean;
  showUpiQr: boolean;
  showVehicleSample?: boolean;
  footerNote: string;
}

function isVeryDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 95;
}

function getDisplayAccent(hex: string, isDark: boolean): string {
  if (!isDark) return hex;
  const normalized = hex.trim().toLowerCase();
  if (normalized === '#111827') return '#F9FAFB';
  if (normalized === '#07382d') return '#34D399';
  if (normalized === '#1474ba') return '#60A5FA';
  if (normalized === '#9f2d2d') return '#F87171';
  return isVeryDarkHex(normalized) ? '#F9FAFB' : hex;
}

interface SampleLineItem {
  name: string;
  qty: number;
  rate: number;
}

const SAMPLE_ITEMS_BY_TYPE: Record<BusinessType, SampleLineItem[]> = {
  kirana: [
    { name: 'Basmati Rice (5kg)', qty: 1, rate: 480 },
    { name: 'Fortune Oil (1L)', qty: 2, rate: 145 },
    { name: 'Tata Salt (1kg)', qty: 1, rate: 28 },
  ],
  mechanic: [
    { name: 'Full Engine Service', qty: 1, rate: 850 },
    { name: 'Engine Oil (1L)', qty: 2, rate: 420 },
    { name: 'Air Filter Change', qty: 1, rate: 260 },
  ],
  autoparts: [
    { name: 'Brake Pad Set (Front)', qty: 1, rate: 650 },
    { name: 'Clutch Cable OEM', qty: 2, rate: 180 },
    { name: 'Spark Plug (NGK)', qty: 2, rate: 125 },
  ],
  garments: [
    { name: 'Cotton Shirt (L)', qty: 2, rate: 699 },
    { name: 'Denim Jeans (32)', qty: 1, rate: 1299 },
    { name: 'Basic Tee (M)', qty: 1, rate: 349 },
  ],
  general: [
    { name: 'LED Bulb 9W (Pack)', qty: 2, rate: 120 },
    { name: 'Extension Board 4-Way', qty: 1, rate: 450 },
    { name: 'Adhesive Tape Roll', qty: 3, rate: 45 },
  ],
};

function fmtInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const BahiKhataPreview: React.FC<BahiKhataPreviewProps> = ({
  businessType = 'general',
  shopName,
  shopLogoUrl,
  shopGstin,
  shopPhone,
  shopEmail,
  shopUpiId,
  shopAddress,
  template,
  accentColor,
  showAuspicious,
  auspiciousText,
  showLogo,
  showGstin,
  showCustomerPhone,
  showSmartQr,
  showUpiQr,
  showVehicleSample = false,
  footerNote,
}) => {
  const { isDark } = useTheme();
  const [logoError, setLogoError] = useState(false);
  useEffect(() => {
    setLogoError(false);
  }, [shopLogoUrl]);
  const hasCustomLogo = Boolean(shopLogoUrl) && !logoError;
  const isKhata = template === 'bahikhata';
  const isMinimal = template === 'minimal';
  const paperBg = isDark ? '#1A1D21' : '#FFFFFF';
  const textPrimary = isDark ? '#F9FAFB' : '#1A1A1A';
  const textMuted = isDark ? '#A1A1AA' : '#4B5563';
  const ruleColor = isDark ? 'rgba(255,255,255,0.12)' : '#D1D5DB';
  const softTint = isDark ? 'rgba(255,255,255,0.05)' : '#F7F8FA';
  const headerStripBg = isDark ? 'rgba(255,255,255,0.10)' : '#F1F5F9';
  const displayAccent = getDisplayAccent(accentColor, isDark);
  const paidColor = isDark ? '#12D18E' : '#0B8057';
  const paidBg = isDark ? 'rgba(0,175,102,0.18)' : '#E6F7EF';

  const sampleItems = SAMPLE_ITEMS_BY_TYPE[businessType] ?? SAMPLE_ITEMS_BY_TYPE.general;
  const sampleTotal = sampleItems.reduce((sum, item) => sum + item.qty * item.rate, 0);

  return (
    <View>
      {/* Top perforated punch edge for authentic Bahi-Khata Parchi */}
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
          borderColor: isKhata ? displayAccent : ruleColor,
          borderWidth: 1,
          borderLeftWidth: isKhata ? 5 : 1,
        }}
        className="overflow-hidden rounded-xl p-4">
        {/* Optional Auspicious Top Invocation */}
        {isKhata && showAuspicious ? (
          <Text
            size="c1"
            className="mb-2 text-center font-bold"
            style={{ color: displayAccent, letterSpacing: 0.4 }}>
            {auspiciousText || '॥ श्री गणेशाय नमः ॥'}
          </Text>
        ) : null}

        {/* Balanced 2-Column Billhead: Equal-height LEFT (Tag + Logo/Name + Mob/Email/GSTIN) | RIGHT (Date + Bill QR) */}
        <View className="flex-row items-stretch justify-between gap-2.5">
          <View className="min-w-0 flex-1 justify-between pr-1">
            <View>
              <View
                style={{ backgroundColor: headerStripBg }}
                className="mb-1 self-start rounded px-1.5 py-0.5">
                <Text
                  style={{
                    color: displayAccent,
                    fontSize: 9,
                    fontWeight: '700',
                    fontVariant: ['tabular-nums'],
                    lineHeight: 12,
                  }}>
                  BILL #BH-2026-0042
                </Text>
              </View>

              <View className="flex-row items-center gap-1.5">
                {showLogo ? (
                  <View className="h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white p-0.5">
                    {hasCustomLogo ? (
                      <Image
                        source={{ uri: shopLogoUrl as string }}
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
                    color: isKhata ? displayAccent : textPrimary,
                    fontSize: 15,
                    fontWeight: '800',
                    letterSpacing: 0.2,
                    lineHeight: 19,
                  }}>
                  {shopName || 'Your Shop Name'}
                </Text>
              </View>
            </View>

            <View className="mt-1 gap-0.5">
              {!isMinimal && shopPhone ? (
                <Text
                  numberOfLines={1}
                  style={{ color: textMuted, fontSize: 10, lineHeight: 13, fontVariant: ['tabular-nums'] }}>
                  Mob: {shopPhone}
                </Text>
              ) : null}
              {!isMinimal ? (
                <Text
                  numberOfLines={1}
                  style={{
                    color: textMuted,
                    fontSize: 10,
                    lineHeight: 13,
                    opacity: shopEmail ? 1 : 0.65,
                  }}>
                  Email: {shopEmail || '[yourshop@email.com]'}
                </Text>
              ) : null}
              {showGstin ? (
                <Text
                  numberOfLines={1}
                  style={{
                    color: textMuted,
                    fontSize: 10,
                    lineHeight: 13,
                    fontVariant: ['tabular-nums'],
                    opacity: shopGstin ? 1 : 0.65,
                  }}>
                  GSTIN: {shopGstin || '[27AAPFU0939F1ZV]'}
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
              Date: 25/12/2026
            </Text>
            {showSmartQr ? (
              <View className="mt-1 items-center rounded-md bg-white p-0.5">
                <QRCode
                  value="https://bahihisab.com/i/BH-2026-0042"
                  size={52}
                  color="#07382D"
                  backgroundColor="#FFFFFF"
                />
                <Text
                  className="mt-0.5 text-center font-bold"
                  style={{ color: '#4B5563', fontSize: 7, lineHeight: 9 }}>
                  Bill QR
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Customer + Status Strip */}
        <View
          style={{
            borderTopColor: displayAccent,
            borderBottomColor: displayAccent,
            backgroundColor: softTint,
          }}
          className="my-2.5 flex-row items-center justify-between gap-2 border-y px-2 py-1.5">
          <Text size="c1" numberOfLines={1} className="flex-1" style={{ color: textPrimary }}>
            <Text size="c1" className="font-bold" style={{ color: textPrimary }}>
              {isKhata ? 'ग्राहक: ' : 'Customer: '}
            </Text>
            Ramesh Sharma{showCustomerPhone ? ' • 98765 43210' : ''}
          </Text>
          <View
            style={{ backgroundColor: paidBg, borderColor: paidColor }}
            className="rounded border px-1.5 py-0.5">
            <Text
              style={{
                color: paidColor,
                fontSize: 9,
                fontWeight: '800',
                letterSpacing: 0.4,
                lineHeight: 12,
              }}>
              PAID
            </Text>
          </View>
        </View>

        {showVehicleSample ? (
          <View
            style={{ backgroundColor: softTint }}
            className="-mt-1 mb-2 rounded-lg px-2 py-1">
            <Text size="c1" style={{ color: textMuted, fontVariant: ['tabular-nums'] }}>
              <Text size="c1" className="font-bold" style={{ color: textPrimary }}>
                Vehicle:{' '}
              </Text>
              Bus • [RJ14 PA 4421] • 42,500 km
            </Text>
          </View>
        ) : null}

        {/* Ruled Ledger Table */}
        <View
          style={{
            backgroundColor: headerStripBg,
            borderBottomColor: displayAccent,
          }}
          className="flex-row items-center rounded-t-md border-b px-2 py-1.5">
          <Text size="c1" className="flex-1 font-bold uppercase" style={{ color: displayAccent }}>
            {isKhata ? 'विवरण / Item' : 'Item'}
          </Text>
          <Text size="c1" className="w-10 text-right font-bold uppercase" style={{ color: displayAccent }}>
            Qty
          </Text>
          <Text size="c1" className="w-12 text-right font-bold uppercase" style={{ color: displayAccent }}>
            Rate
          </Text>
          <Text size="c1" className="w-20 text-right font-bold uppercase" style={{ color: displayAccent }}>
            Amt
          </Text>
        </View>

        {sampleItems.map((row, idx) => (
          <View
            key={row.name}
            style={{
              borderBottomColor: ruleColor,
              borderBottomWidth: idx < sampleItems.length - 1 ? 1 : 0,
              borderStyle: 'dashed',
            }}
            className="flex-row items-center px-2 py-1.5">
            <Text size="c1" numberOfLines={1} className="flex-1 pr-1" style={{ color: textPrimary }}>
              {isKhata ? `${idx + 1}. ` : ''}
              {row.name}
            </Text>
            <Text size="c1" className="w-10 text-right" style={{ color: textMuted, fontVariant: ['tabular-nums'] }}>
              {row.qty}
            </Text>
            <Text size="c1" className="w-12 text-right" style={{ color: textMuted, fontVariant: ['tabular-nums'] }}>
              {row.rate.toLocaleString('en-IN')}
            </Text>
            <Text size="c1" className="w-20 text-right font-bold" style={{ color: textPrimary, fontVariant: ['tabular-nums'] }}>
              {fmtInr(row.qty * row.rate)}
            </Text>
          </View>
        ))}

        {/* Grand Total Band */}
        <View
          style={{ borderTopColor: displayAccent, borderBottomColor: displayAccent }}
          className="mt-2 flex-row items-center justify-between border-y px-2 py-2">
          <Text size="p2" className="font-bold" style={{ color: isKhata ? displayAccent : textPrimary }}>
            {isKhata ? 'कुल योग / Total' : 'Total'}
          </Text>
          <Text
            size="s2"
            className="font-bold"
            style={{ color: isKhata ? displayAccent : textPrimary, fontVariant: ['tabular-nums'] }}>
            {fmtInr(sampleTotal)}
          </Text>
        </View>

        {/* Clean Borderless UPI Payment Section (No boxy bg/border, shows UPI ID) */}
        {showUpiQr ? (
          <View className="mt-3.5 flex-row items-center justify-center gap-3 px-2 py-1">
            <View className="shrink-0 rounded-lg bg-white p-1">
              <QRCode
                value={`upi://pay?pa=shop@okaxis&am=${sampleTotal}`}
                size={52}
                color={accentColor}
                backgroundColor="#FFFFFF"
              />
            </View>
            <View className="min-w-0 flex-1">
              <Text
                numberOfLines={1}
                style={{ color: textPrimary, fontSize: 12, fontWeight: '700', lineHeight: 16 }}>
                Scan to Pay via UPI
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  color: isDark ? '#E4E4E7' : '#374151',
                  fontSize: 10,
                  fontWeight: '600',
                  lineHeight: 14,
                  marginTop: 1,
                  opacity: shopUpiId ? 1 : 0.7,
                }}>
                UPI ID: {shopUpiId || '[shopname@okaxis]'}
              </Text>
              <Text
                numberOfLines={1}
                style={{ color: textMuted, fontSize: 9.5, lineHeight: 13, marginTop: 1 }}>
                GPay • PhonePe • Paytm
              </Text>
            </View>
          </View>
        ) : null}

        <Text size="c1" className="mt-3 text-center font-semibold" style={{ color: textMuted }}>
          {footerNote || 'Thank you! Visit again.'}
        </Text>
        {!isMinimal ? (
          <Text
            size="c1"
            className="mt-0.5 text-center"
            style={{ color: textMuted, opacity: shopAddress ? 1 : 0.65 }}>
            {shopAddress || '[Your Shop Address, City]'}
          </Text>
        ) : null}

        {/* Perforated tear-off cut line */}
        {isKhata ? (
          <View className="mt-3 flex-row items-center justify-center gap-1.5 opacity-70">
            <Ionicons name="cut-outline" size={13} color={displayAccent} />
            <Text size="c1" style={{ color: displayAccent, letterSpacing: 1.5 }}>
              - - - - - - - - - - - - -
            </Text>
          </View>
        ) : null}

        {/* Subtle Full-Width Print-Friendly Brand Strip */}
        <View
          style={{
            backgroundColor: softTint,
            marginHorizontal: -16,
            marginBottom: -16,
            marginTop: 12,
          }}
          className="flex-row items-center justify-center gap-1.5 py-2.5">
          <Text
            style={{
              color: textMuted,
              fontSize: 8.5,
              fontWeight: '600',
              letterSpacing: 1.2,
            }}>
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
