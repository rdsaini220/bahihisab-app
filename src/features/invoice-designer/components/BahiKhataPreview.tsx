import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';
import LogoSVG from '@/assets/logo/logo.svg';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import type { InvoiceTemplateType } from '@/types/pos';

interface BahiKhataPreviewProps {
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

const SAMPLE_ITEMS = [
  { name: 'Basmati Rice (5kg)', qty: '1', rate: '480', amt: '480.00' },
  { name: 'Fortune Oil (1L)', qty: '2', rate: '145', amt: '290.00' },
  { name: 'Tata Salt (1kg)', qty: '1', rate: '28', amt: '28.00' },
];

export const BahiKhataPreview: React.FC<BahiKhataPreviewProps> = ({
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
  const softTint = isDark ? 'rgba(255,255,255,0.04)' : '#F7F8FA';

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
          borderColor: isKhata ? accentColor : ruleColor,
          borderWidth: 1,
          borderLeftWidth: isKhata ? 5 : 1,
        }}
        className="overflow-hidden rounded-xl p-4">
        {/* Optional Auspicious Top Invocation */}
        {isKhata && showAuspicious ? (
          <Text
            size="c1"
            className="mb-2 text-center font-bold"
            style={{ color: accentColor, letterSpacing: 0.4 }}>
            {auspiciousText || '॥ श्री गणेशाय नमः ॥'}
          </Text>
        ) : null}

        {/* Balanced 2-Column Billhead: Equal-height LEFT (Tag + Logo/Name + Mob/Email/GSTIN) | RIGHT (Date + Bill QR) */}
        <View className="flex-row items-stretch justify-between gap-2.5">
          <View className="min-w-0 flex-1 justify-between pr-1">
            <View>
              <View
                style={{ backgroundColor: softTint }}
                className="mb-1 self-start rounded px-1.5 py-0.5">
                <Text
                  style={{
                    color: accentColor,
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
                    color: isKhata ? accentColor : textPrimary,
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
                  style={{ color: textMuted, fontSize: 7, lineHeight: 9 }}>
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
            Ramesh Sharma{showCustomerPhone ? ' • 98765 43210' : ''}
          </Text>
          <Text size="c1" className="font-bold uppercase" style={{ color: accentColor }}>
            Paid
          </Text>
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
          style={{ borderBottomColor: accentColor }}
          className="flex-row border-b pb-1">
          <Text size="c1" className="flex-1 font-bold uppercase" style={{ color: accentColor }}>
            {isKhata ? 'विवरण / Item' : 'Item'}
          </Text>
          <Text size="c1" className="w-10 text-right font-bold uppercase" style={{ color: accentColor }}>
            Qty
          </Text>
          <Text size="c1" className="w-12 text-right font-bold uppercase" style={{ color: accentColor }}>
            Rate
          </Text>
          <Text size="c1" className="w-16 text-right font-bold uppercase" style={{ color: accentColor }}>
            Amt
          </Text>
        </View>

        {SAMPLE_ITEMS.map((row, idx) => (
          <View
            key={row.name}
            style={{
              borderBottomColor: ruleColor,
              borderBottomWidth: idx < SAMPLE_ITEMS.length - 1 ? 1 : 0,
              borderStyle: 'dashed',
            }}
            className="flex-row items-center py-1.5">
            <Text size="c1" numberOfLines={1} className="flex-1 pr-1" style={{ color: textPrimary }}>
              {isKhata ? `${idx + 1}. ` : ''}
              {row.name}
            </Text>
            <Text size="c1" className="w-10 text-right" style={{ color: textMuted, fontVariant: ['tabular-nums'] }}>
              {row.qty}
            </Text>
            <Text size="c1" className="w-12 text-right" style={{ color: textMuted, fontVariant: ['tabular-nums'] }}>
              {row.rate}
            </Text>
            <Text size="c1" className="w-16 text-right font-bold" style={{ color: textPrimary, fontVariant: ['tabular-nums'] }}>
              ₹{row.amt}
            </Text>
          </View>
        ))}

        {/* Grand Total Band */}
        <View
          style={{ borderTopColor: accentColor, borderBottomColor: accentColor }}
          className="mt-2 flex-row items-center justify-between border-y py-2">
          <Text size="p2" className="font-bold" style={{ color: isKhata ? accentColor : textPrimary }}>
            {isKhata ? 'कुल योग / Total' : 'Total'}
          </Text>
          <Text
            size="s2"
            className="font-bold"
            style={{ color: isKhata ? accentColor : textPrimary, fontVariant: ['tabular-nums'] }}>
            ₹798.00
          </Text>
        </View>

        {/* Clean Borderless UPI Payment Section (No boxy bg/border, shows UPI ID) */}
        {showUpiQr ? (
          <View className="mt-3.5 flex-row items-center justify-center gap-3 px-2 py-1">
            <View className="shrink-0 rounded-lg bg-white p-1">
              <QRCode
                value="upi://pay?pa=shop@okaxis&am=798"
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
            <Ionicons name="cut-outline" size={13} color={accentColor} />
            <Text size="c1" style={{ color: accentColor, letterSpacing: 1.5 }}>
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
