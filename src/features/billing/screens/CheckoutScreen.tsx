import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { InvoiceActionButtons } from '@/components/pos/InvoiceActionButtons';
import { MoneyText } from '@/components/pos/MoneyText';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useVerticalConfig } from '@/core/config/verticalConfig';
import { VALIDATION_LIMITS } from '@/core/constants/validation.constants';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useShopStore } from '@/core/store/shop.store';
import { useInvoice, useUpdatePaymentStatus } from '@/features/billing/api/useBillingApi';
import { SaleInvoiceBahiKhataView } from '@/features/billing/components/SaleInvoiceBahiKhataView';
import { VehicleDetailsSheet } from '@/features/billing/components/VehicleDetailsSheet';
import { shareInvoiceAsImageWithText } from '@/features/billing/utils/shareInvoiceImage';
import type { PaymentMode, VehicleInfo } from '@/types/pos';
import { cn } from '@/utils/cn';
import { sanitizeInputText } from '@/utils/inputSanitizer';
import { buildUpiUri } from '@/utils/upi';
import { isValidPhoneNumber } from '@/utils/validation';

type QrTab = 'upi' | 'smart_qr';

interface CheckoutScreenProps {
  invoiceId: string;
  onShareWhatsApp: (invoiceId: string) => void;
  onPrintThermal: (invoiceId: string) => void;
  onDownloadReceipt: (invoiceId: string) => void;
  onDoneNewBill: () => void;
}

const PAYMENT_MODES: Array<{
  key: Exclude<PaymentMode, 'udhar'>;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { key: 'upi', label: 'UPI / Online', icon: 'qr-code-outline' },
  { key: 'cash', label: 'Cash', icon: 'cash-outline' },
];

function sanitizeDecimal(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return parts[0];
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
}

function toTenDigitMobile(raw?: string | null): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(0, 10);
}

export const CheckoutScreen: React.FC<CheckoutScreenProps> = ({
  invoiceId,
  onShareWhatsApp,
  onPrintThermal,
  onDownloadReceipt,
  onDoneNewBill,
}) => {
  const { colors } = useTheme();
  const activeShop = useShopStore((s) => s.activeShop);
  const vertical = useVerticalConfig();
  const { normalScrollStyle } = useSafeAreaPadding();
  const captureRef = useRef<View | null>(null);
  const [qrTab, setQrTab] = useState<QrTab>('upi');
  const [selectedMode, setSelectedMode] = useState<PaymentMode>('upi');
  const [checkoutStatus, setCheckoutStatus] = useState<'paid' | 'partial' | 'pending'>('paid');
  const [partialPaidText, setPartialPaidText] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [vehicleInfo, setVehicleInfo] = useState<VehicleInfo | null>(null);
  const [vehicleSheetOpen, setVehicleSheetOpen] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [partialError, setPartialError] = useState<string | null>(null);

  const query = useInvoice(invoiceId);
  const updateStatus = useUpdatePaymentStatus();
  const invoice = query.data;

  const totalAmount = useMemo(() => Number(invoice?.total_amount ?? 0), [invoice?.total_amount]);

  useEffect(() => {
    if (!invoice) return;
    if (invoice.customer_name) setCustomerName(invoice.customer_name);
    if (invoice.customer_phone) setCustomerPhone(toTenDigitMobile(invoice.customer_phone));
    if (invoice.vehicle_info) setVehicleInfo(invoice.vehicle_info);
    if (invoice.payment_status === 'partial' && Number(invoice.paid_amount) > 0) {
      setCheckoutStatus('partial');
      setPartialPaidText(String(Number(invoice.paid_amount)));
    } else if (invoice.payment_mode === 'udhar' || invoice.payment_status === 'pending') {
      setSelectedMode('udhar');
      setCheckoutStatus('pending');
      setQrTab('smart_qr');
    } else if (invoice.payment_mode === 'cash' || invoice.payment_mode === 'upi') {
      setSelectedMode(invoice.payment_mode);
    }
  }, [invoice]);

  const requiresCustomer = selectedMode === 'udhar' || checkoutStatus !== 'paid';

  const parsedPartialPaid = useMemo(() => {
    const n = Number(partialPaidText);
    return Number.isFinite(n) && n >= 0 ? Number(n.toFixed(2)) : 0;
  }, [partialPaidText]);

  const partialDue = useMemo(() => {
    if (checkoutStatus === 'pending') return totalAmount;
    if (checkoutStatus === 'paid') return 0;
    return Math.max(0, Number((totalAmount - parsedPartialPaid).toFixed(2)));
  }, [checkoutStatus, parsedPartialPaid, totalAmount]);

  const livePhoneHint = useMemo(() => {
    if (!customerPhone) return null;
    if (!/^[6-9]/.test(customerPhone)) {
      return 'Mobile number 6, 7, 8 ya 9 se shuru hona chahiye';
    }
    if (customerPhone.length === 10 && !isValidPhoneNumber(customerPhone)) {
      return 'Invalid mobile number';
    }
    return null;
  }, [customerPhone]);

  const displayedPhoneError = phoneError || livePhoneHint;

  const partialPresets = useMemo(() => {
    if (totalAmount <= 1) return [];
    const options: Array<{ label: string; value: number }> = [];
    const half = Math.round(totalAmount * 0.5);
    const quarter = Math.round(totalAmount * 0.25);
    if (quarter > 0 && quarter < totalAmount) {
      options.push({ label: `25% (₹${quarter})`, value: quarter });
    }
    if (half > 0 && half < totalAmount && half !== quarter) {
      options.push({ label: `50% (₹${half})`, value: half });
    }
    if (totalAmount > 100 && ![quarter, half].includes(100)) {
      options.push({ label: '₹100', value: 100 });
    } else if (totalAmount > 50 && ![quarter, half].includes(50)) {
      options.push({ label: '₹50', value: 50 });
    }
    return options;
  }, [totalAmount]);

  const activeUpiAmount =
    checkoutStatus === 'partial' && parsedPartialPaid > 0 && parsedPartialPaid < totalAmount
      ? parsedPartialPaid.toFixed(2)
      : invoice?.total_amount;

  const effectiveUpiUri = useMemo(() => {
    if (!invoice) return '';
    if (checkoutStatus === 'partial' && activeShop?.upi_id && parsedPartialPaid > 0) {
      const custom = buildUpiUri({
        upiId: activeShop.upi_id,
        payeeName: activeShop.name || BRAND_CONFIG.name,
        amount: activeUpiAmount,
        note: `Partial ${invoice.invoice_number}`,
        transactionRef: invoice.invoice_number,
      });
      if (custom) return custom;
    }
    return invoice.upi_uri ?? '';
  }, [activeShop?.name, activeShop?.upi_id, activeUpiAmount, checkoutStatus, invoice, parsedPartialPaid]);

  const buildLiveInvoice = (override?: Partial<typeof invoice>) => {
    if (!invoice) return null;
    const paidStr =
      checkoutStatus === 'paid'
        ? totalAmount.toFixed(2)
        : checkoutStatus === 'pending'
          ? '0.00'
          : parsedPartialPaid.toFixed(2);
    const dueStr =
      checkoutStatus === 'paid'
        ? '0.00'
        : checkoutStatus === 'pending'
          ? totalAmount.toFixed(2)
          : partialDue.toFixed(2);

    return {
      ...invoice,
      ...(override ?? {}),
      payment_status: selectedMode === 'udhar' ? 'pending' : checkoutStatus,
      payment_mode: selectedMode,
      paid_amount: override?.paid_amount ?? paidStr,
      due_amount: override?.due_amount ?? dueStr,
      customer_name: customerName.trim() || invoice.customer_name,
      customer_phone: customerPhone || invoice.customer_phone,
      vehicle_info: vehicleInfo ?? invoice.vehicle_info,
    };
  };

  const handleMarkPaidAndNewBill = async (shareAfterSave = false) => {
    if (!invoice) {
      onDoneNewBill();
      return;
    }

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\D/g, '');
    const targetStatus = selectedMode === 'udhar' ? 'pending' : checkoutStatus;

    let hasError = false;
    setNameError(null);
    setPhoneError(null);
    setPartialError(null);

    if (targetStatus === 'partial') {
      if (parsedPartialPaid <= 0) {
        setPartialError('Abhi mila hua amount daalein (₹0 se zyada).');
        hasError = true;
      } else if (parsedPartialPaid >= totalAmount) {
        setPartialError('Poora amount mil gaya hai — upar "Paid" select karein.');
        hasError = true;
      }
    }

    if (requiresCustomer) {
      if (!cleanName) {
        setNameError('Customer ka naam zaroori hai.');
        hasError = true;
      }
      if (!cleanPhone) {
        setPhoneError('10-digit mobile number zaroori hai.');
        hasError = true;
      } else if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        setPhoneError('Invalid mobile number — 6 se 9 ke beech start aur 10 digits daalein.');
        hasError = true;
      }
    } else if (cleanPhone.length > 0 && !/^[6-9]\d{9}$/.test(cleanPhone)) {
      setPhoneError('Invalid mobile number — 6 se 9 ke beech start aur 10 digits daalein.');
      hasError = true;
    }

    if (hasError) return;

    try {
      const updated = await updateStatus.mutateAsync({
        invoiceId: invoice.id,
        payment_status: targetStatus,
        payment_mode: selectedMode,
        paid_amount: targetStatus === 'partial' ? parsedPartialPaid.toFixed(2) : undefined,
        customer_name: cleanName || null,
        customer_phone: cleanPhone || null,
        vehicle_info: vehicleInfo ?? undefined,
      });
      const liveInvoice = buildLiveInvoice(updated);
      if (shareAfterSave && liveInvoice) {
        await shareInvoiceAsImageWithText({
          viewRef: captureRef,
          invoice: liveInvoice,
          shop: activeShop,
          fallbackPdfShare: async () => onShareWhatsApp(invoice.id),
        });
      }
      onDoneNewBill();
    } catch {
      // Error toast already shown; keep user on screen if validation failed
    }
  };

  if (query.isLoading) {
    return (
      <ScreenContainer>
        <Header title="Checkout" showBackButton />
        <LoadingState />
      </ScreenContainer>
    );
  }

  if (query.isError || !invoice) {
    return (
      <ScreenContainer>
        <Header title="Checkout" showBackButton />
        <AppContainer className="pt-4">
          <EmptyState
            type="error"
            title="Invoice not found"
            description={query.error?.message || 'Unable to load invoice details.'}
            actionLabel="Retry"
            onAction={() => query.refetch()}
          />
        </AppContainer>
      </ScreenContainer>
    );
  }

  const primaryCtaLabel =
    selectedMode === 'udhar' || checkoutStatus === 'pending'
      ? 'Save Udhar'
      : checkoutStatus === 'partial'
        ? parsedPartialPaid > 0 && parsedPartialPaid < totalAmount
          ? `Save • ₹${parsedPartialPaid.toFixed(0)} Paid`
          : 'Save Partial'
        : 'Mark Paid';

  return (
    <ScreenContainer>
      <Header title={`${vertical.billTitle} Ready`} showBackButton />

      <ScrollView contentContainerStyle={normalScrollStyle} keyboardShouldPersistTaps="handled">
        <AppContainer className="gap-4 pt-3 pb-6">
          {/* Top Bill Ready Summary Card */}
          <View className="flex-row items-center justify-between rounded-2xl border border-primary/20 bg-emerald-soft px-4 py-3.5">
            <View className="min-w-0 flex-1 flex-row items-center gap-3 pr-2">
              <Ionicons name="checkmark-circle" size={28} color={colors.successDark} />
              <View className="min-w-0 flex-1">
                <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
                  {vertical.billTitle}
                </Text>
                <Text
                  size="c1"
                  variant="muted"
                  numberOfLines={1}
                  style={{ fontVariant: ['tabular-nums'] }}>
                  {invoice.invoice_number} • {invoice.items.length} item(s) •{' '}
                  {Number(invoice.tax_amount) > 0 ? 'Tax incl.' : 'Non-GST'}
                </Text>
              </View>
            </View>
            <MoneyText amount={invoice.total_amount} size="h4" className="font-bold text-foreground" />
          </View>

          {/* Payment Status Segmented Control */}
          <View className="gap-2">
            <View className="flex-row rounded-full border border-border bg-muted p-1">
              {(
                [
                  { key: 'paid', label: 'Paid' },
                  { key: 'partial', label: 'Partial' },
                  { key: 'pending', label: 'Udhar' },
                ] as const
              ).map((s) => {
                const active = checkoutStatus === s.key;
                return (
                  <Pressable
                    key={s.key}
                    onPress={() => {
                      setCheckoutStatus(s.key);
                      setNameError(null);
                      setPhoneError(null);
                      setPartialError(null);
                      if (s.key === 'pending') {
                        setSelectedMode('udhar');
                        setQrTab('smart_qr');
                      } else {
                        if (selectedMode === 'udhar') setSelectedMode('upi');
                        setQrTab('upi');
                      }
                    }}
                    className={cn(
                      'min-h-10 flex-1 items-center justify-center rounded-full active:opacity-80',
                      active ? 'bg-secondary' : 'bg-transparent'
                    )}>
                    <Text
                      size="c1"
                      className={cn('font-bold', active ? 'text-white' : 'text-muted-foreground')}>
                      {s.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Payment Mode (only when some money is received right now) */}
            {checkoutStatus !== 'pending' ? (
              <View className="flex-row gap-2.5">
                {PAYMENT_MODES.map((m) => {
                  const active = selectedMode === m.key;
                  return (
                    <Pressable
                      key={m.key}
                      onPress={() => setSelectedMode(m.key)}
                      className={cn(
                        'h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border active:opacity-80',
                        active ? 'border-primary bg-emerald-soft' : 'border-border bg-card'
                      )}>
                      <Ionicons
                        name={m.icon}
                        size={16}
                        color={active ? colors.primary : colors.mutedForeground}
                      />
                      <Text
                        size="c1"
                        className={cn('font-bold', active ? 'text-primary' : 'text-foreground')}>
                        {m.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>

          {/* Partial Payment Amount Card */}
          {checkoutStatus === 'partial' ? (
            <View className="gap-3 rounded-2xl border border-primary/25 bg-card p-4">
              <View className="flex-row items-center justify-between gap-2">
                <Text size="p2" className="font-bold text-foreground">
                  Abhi kitna mila? (Paid Now)
                </Text>
                <Text size="c1" variant="muted" style={{ fontVariant: ['tabular-nums'] }}>
                  Total: ₹{totalAmount.toFixed(2)}
                </Text>
              </View>

              <Input
                value={partialPaidText}
                onChangeText={(txt) => {
                  setPartialPaidText(sanitizeDecimal(txt));
                  if (partialError) setPartialError(null);
                }}
                keyboardType="decimal-pad"
                placeholder="0.00"
                leftSlot={
                  <Text size="h4" className="font-bold text-primary">
                    ₹
                  </Text>
                }
                rightSlot={
                  partialError ? (
                    <Ionicons name="alert-circle" size={18} color={colors.error} />
                  ) : null
                }
                inputStyle={{ fontVariant: ['tabular-nums'], fontWeight: '700', fontSize: 20 }}
              />

              {partialError ? (
                <Text size="c1" style={{ color: colors.error }} className="-mt-1.5 font-semibold">
                  {partialError}
                </Text>
              ) : null}

              {partialPresets.length > 0 ? (
                <View className="flex-row flex-wrap gap-2">
                  {partialPresets.map((p) => {
                    const active = parsedPartialPaid === p.value;
                    return (
                      <Pressable
                        key={p.label}
                        onPress={() => {
                          setPartialPaidText(String(p.value));
                          if (partialError) setPartialError(null);
                        }}
                        className={cn(
                          'rounded-full border px-3 py-1.5 active:opacity-75',
                          active ? 'border-primary bg-emerald-soft' : 'border-border bg-muted'
                        )}>
                        <Text
                          size="c1"
                          className={cn('font-bold', active ? 'text-primary' : 'text-foreground')}>
                          {p.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              {/* Live Paid vs Remaining Udhar Split */}
              <View className="flex-row gap-2.5 pt-0.5">
                <View className="flex-1 rounded-xl bg-emerald-soft px-3 py-2.5">
                  <Text size="c1" className="font-medium text-primary">
                    Abhi Mila
                  </Text>
                  <MoneyText
                    amount={parsedPartialPaid.toFixed(2)}
                    size="s2"
                    className="font-extrabold text-primary"
                  />
                </View>
                <View className="flex-1 rounded-xl bg-warning-soft px-3 py-2.5">
                  <Text size="c1" className="font-medium text-warning-dark dark:text-warning">
                    Baaki Udhar
                  </Text>
                  <MoneyText
                    amount={partialDue.toFixed(2)}
                    size="s2"
                    className="font-extrabold text-warning-dark dark:text-warning"
                  />
                </View>
              </View>
            </View>
          ) : null}

          {/* Customer Details Card */}
          <View className="gap-3 rounded-2xl border border-border bg-card p-4">
            <View className="flex-row items-center justify-between gap-2">
              <Text size="p2" className="font-bold text-foreground">
                Customer Details
              </Text>
              <View
                className={cn(
                  'rounded-full px-2.5 py-0.5',
                  requiresCustomer ? 'bg-warning-soft' : 'bg-muted'
                )}>
                <Text
                  size="c1"
                  className={cn(
                    'font-bold',
                    requiresCustomer ? 'text-warning-dark dark:text-warning' : 'text-muted-foreground'
                  )}>
                  {checkoutStatus === 'partial'
                    ? 'Required for Partial'
                    : checkoutStatus === 'pending'
                      ? 'Required for Udhar'
                      : 'Optional'}
                </Text>
              </View>
            </View>

            <View className="gap-1">
              <Input
                value={customerName}
                onChangeText={(txt) => {
                  setCustomerName(
                    sanitizeInputText(txt, { maxLength: VALIDATION_LIMITS.MAX_NAME_LENGTH })
                  );
                  if (nameError) setNameError(null);
                }}
                maxLength={VALIDATION_LIMITS.MAX_NAME_LENGTH}
                placeholder={requiresCustomer ? 'Customer name *' : 'Customer name (optional)'}
                leftIcon="person-outline"
                rightSlot={
                  nameError ? (
                    <Ionicons name="alert-circle" size={18} color={colors.error} />
                  ) : null
                }
              />
              {nameError ? (
                <Text size="c1" style={{ color: colors.error }} className="pl-1 font-semibold">
                  {nameError}
                </Text>
              ) : null}
            </View>

            <View className="gap-1">
              <Input
                value={customerPhone}
                onChangeText={(txt) => {
                  const digits = txt.replace(/\D/g, '').slice(0, 10);
                  setCustomerPhone(digits);
                  if (phoneError) setPhoneError(null);
                }}
                placeholder={
                  requiresCustomer ? '10-digit mobile number *' : 'Mobile number (optional)'
                }
                keyboardType="phone-pad"
                maxLength={10}
                leftIcon="call-outline"
                rightSlot={
                  displayedPhoneError ? (
                    <Ionicons name="alert-circle" size={18} color={colors.error} />
                  ) : customerPhone.length === 10 && /^[6-9]\d{9}$/.test(customerPhone) ? (
                    <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
                  ) : null
                }
              />
              {displayedPhoneError ? (
                <Text size="c1" style={{ color: colors.error }} className="pl-1 font-semibold">
                  {displayedPhoneError}
                </Text>
              ) : null}
            </View>

            {vertical.supportsVehicleDetails ? (
              <Pressable
                onPress={() => setVehicleSheetOpen(true)}
                className="flex-row items-center justify-between rounded-xl border border-primary/25 bg-emerald-soft px-3.5 py-2.5 active:opacity-80">
                <View className="min-w-0 flex-1 flex-row items-center gap-2 pr-2">
                  <Ionicons name="bus-outline" size={16} color={colors.primary} />
                  <Text size="c1" numberOfLines={1} className="font-bold text-primary">
                    {vehicleInfo?.vehicle_number
                      ? `${vehicleInfo.vehicle_number}${vehicleInfo.odometer_km ? ` • ${vehicleInfo.odometer_km} km` : ''}`
                      : 'Add Vehicle / Bus Details'}
                  </Text>
                </View>
                <Text size="c1" className="font-bold text-primary">
                  {vehicleInfo ? 'Edit' : 'Add'}
                </Text>
              </Pressable>
            ) : null}
          </View>

          {/* Dual QR Tabs (Hide Pay via UPI on full Udhar where ₹0 is paid now) */}
          {checkoutStatus !== 'pending' ? (
            <View className="flex-row rounded-2xl border border-border bg-muted p-1">
              {(
                [
                  {
                    key: 'upi',
                    label:
                      checkoutStatus === 'partial' && parsedPartialPaid > 0
                        ? `UPI ₹${parsedPartialPaid.toFixed(0)}`
                        : 'Pay via UPI',
                    icon: 'wallet-outline' as const,
                  },
                  { key: 'smart_qr', label: 'Smart Invoice QR', icon: 'qr-code-outline' as const },
                ] as const
              ).map((tabItem) => {
                const active = qrTab === tabItem.key;
                return (
                  <Pressable
                    key={tabItem.key}
                    onPress={() => setQrTab(tabItem.key)}
                    className={cn(
                      'min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl active:opacity-80',
                      active && 'bg-secondary'
                    )}>
                    <Ionicons
                      name={tabItem.icon}
                      size={16}
                      color={active ? colors.highlight : colors.mutedForeground}
                    />
                    <Text
                      size="p2"
                      className={cn('font-semibold', active ? 'text-white' : 'text-muted-foreground')}>
                      {tabItem.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {/* Real Scannable QR Code Card */}
          <View className="items-center rounded-2xl border border-border bg-card p-5">
            {(() => {
              const showSmartQr = checkoutStatus === 'pending' || qrTab === 'smart_qr';
              const qrValue = showSmartQr
                ? invoice.qr?.qr_content ||
                  invoice.qr?.preview_url ||
                  `${BRAND_CONFIG.invoicePreviewBaseUrl}/${invoice.id}`
                : effectiveUpiUri;

              if (!qrValue) {
                return (
                  <View className="mb-3 h-44 w-44 items-center justify-center rounded-2xl border border-dashed border-border bg-muted px-4">
                    <Ionicons name="qr-code-outline" size={48} color={colors.mutedForeground} />
                    <Text size="c1" variant="muted" className="mt-2 text-center font-semibold">
                      Add UPI ID in Shop Profile for dynamic QR
                    </Text>
                  </View>
                );
              }

              return (
                <View className="mb-3 rounded-2xl border border-border bg-white p-3.5">
                  <QRCode
                    value={qrValue}
                    size={160}
                    color={colors.secondary}
                    backgroundColor="#FFFFFF"
                    ecl="M"
                  />
                </View>
              );
            })()}
            <Text size="c1" variant="muted" className="text-center">
              {checkoutStatus === 'pending' || qrTab === 'smart_qr'
                ? 'Smart Invoice QR — scan to view bill online'
                : effectiveUpiUri
                  ? checkoutStatus === 'partial' && parsedPartialPaid > 0
                    ? `Scan to pay ₹${parsedPartialPaid.toFixed(2)} via GPay, PhonePe, Paytm`
                    : 'Scan using GPay, PhonePe, or Paytm'
                  : 'Shop UPI ID not configured yet'}
            </Text>
          </View>

          {/* Uniform Share / Print / PDF Row */}
          <InvoiceActionButtons
            shareLabel="Send Image"
            onShareWhatsApp={() => {
              const live = buildLiveInvoice();
              if (!live) return;
              void shareInvoiceAsImageWithText({
                viewRef: captureRef,
                invoice: live,
                shop: activeShop,
                fallbackPdfShare: async () => onShareWhatsApp(invoice.id),
              });
            }}
            onPrint={() => onPrintThermal(invoice.id)}
            onDownloadPdf={() => onDownloadReceipt(invoice.id)}
          />
        </AppContainer>
      </ScrollView>

      {/* Offscreen crisp white paper clone for GPay-style PNG capture */}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', left: -2000, top: 0, width: 390, backgroundColor: '#FFFFFF', padding: 14 }}
        ref={captureRef}
        collapsable={false}>
        <SaleInvoiceBahiKhataView invoice={buildLiveInvoice() ?? invoice} shop={activeShop} forceLightPaper />
      </View>

      <ScreenFooter variant="card">
        <View className="flex-row gap-2.5">
          <Button
            variant="secondary"
            label="Save & Send"
            disabled={updateStatus.isPending}
            leftIcon={<Ionicons name="logo-whatsapp" size={16} color={colors.highlight} />}
            className="flex-1 px-3"
            onPress={() => void handleMarkPaidAndNewBill(true)}
          />
          <Button
            variant="highlight"
            label={primaryCtaLabel}
            loading={updateStatus.isPending}
            disabled={updateStatus.isPending}
            className="flex-1 px-3"
            onPress={() => void handleMarkPaidAndNewBill(false)}
          />
        </View>
      </ScreenFooter>
      <VehicleDetailsSheet
        visible={vehicleSheetOpen}
        initial={vehicleInfo}
        isMechanic={vertical.key === 'mechanic'}
        onClose={() => setVehicleSheetOpen(false)}
        onSave={(info) => {
          setVehicleInfo(info);
          if (info?.driver_name && !customerName.trim()) setCustomerName(info.driver_name);
          if (info?.driver_phone && !customerPhone.trim()) {
            setCustomerPhone(toTenDigitMobile(info.driver_phone));
          }
        }}
      />
    </ScreenContainer>
  );
};
