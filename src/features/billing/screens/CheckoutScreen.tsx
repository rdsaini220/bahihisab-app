import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { InvoiceActionButtons } from '@/components/pos/InvoiceActionButtons';
import { MoneyText } from '@/components/pos/MoneyText';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useVerticalConfig } from '@/core/config/verticalConfig';
import { useInvoice, useUpdatePaymentStatus } from '@/features/billing/api/useBillingApi';
import { SaleInvoiceBahiKhataView } from '@/features/billing/components/SaleInvoiceBahiKhataView';
import { VehicleDetailsSheet } from '@/features/billing/components/VehicleDetailsSheet';
import { shareInvoiceAsImageWithText } from '@/features/billing/utils/shareInvoiceImage';
import type { PaymentMode, VehicleInfo } from '@/types/pos';
import { cn } from '@/utils/cn';

type QrTab = 'upi' | 'smart_qr';

interface CheckoutScreenProps {
  invoiceId: string;
  onShareWhatsApp: (invoiceId: string) => void;
  onPrintThermal: (invoiceId: string) => void;
  onDownloadReceipt: (invoiceId: string) => void;
  onDoneNewBill: () => void;
}

const PAYMENT_MODES: Array<{ key: Exclude<PaymentMode, 'udhar'>; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'upi', label: 'UPI / Online', icon: 'qr-code-outline' },
  { key: 'cash', label: 'Cash', icon: 'cash-outline' },
];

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
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [vehicleInfo, setVehicleInfo] = useState<VehicleInfo | null>(null);
  const [vehicleSheetOpen, setVehicleSheetOpen] = useState(false);
  const [customerError, setCustomerError] = useState<string | null>(null);

  const query = useInvoice(invoiceId);
  const updateStatus = useUpdatePaymentStatus();
  const invoice = query.data;

  useEffect(() => {
    if (!invoice) return;
    if (invoice.customer_name) setCustomerName(invoice.customer_name);
    if (invoice.customer_phone) setCustomerPhone(invoice.customer_phone);
    if (invoice.vehicle_info) setVehicleInfo(invoice.vehicle_info);
    if (invoice.payment_mode === 'udhar') {
      setSelectedMode('udhar');
      setCheckoutStatus('pending');
    } else if (invoice.payment_mode === 'cash' || invoice.payment_mode === 'upi') {
      setSelectedMode(invoice.payment_mode);
    }
  }, [invoice]);

  const requiresCustomer = selectedMode === 'udhar' || checkoutStatus !== 'paid';

  const buildLiveInvoice = (override?: Partial<typeof invoice>) =>
    invoice
      ? {
          ...invoice,
          ...(override ?? {}),
          payment_status: selectedMode === 'udhar' ? 'pending' : checkoutStatus,
          payment_mode: selectedMode,
          customer_name: customerName.trim() || invoice.customer_name,
          customer_phone: customerPhone.replace(/\D/g, '') || invoice.customer_phone,
          vehicle_info: vehicleInfo ?? invoice.vehicle_info,
        }
      : null;

  const handleMarkPaidAndNewBill = async (shareAfterSave = false) => {
    if (!invoice) {
      onDoneNewBill();
      return;
    }

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\D/g, '');
    const targetStatus = selectedMode === 'udhar' ? 'pending' : checkoutStatus;

    // Udhar / Partial bills REQUIRE customer name + 10-digit mobile. Cash/UPI is optional!
    if (requiresCustomer) {
      if (!cleanName) {
        setCustomerError('Udhar bill ke liye customer ka naam zaroori hai.');
        return;
      }
      if (cleanPhone.length < 10) {
        setCustomerError('Udhar bill ke liye valid 10-digit mobile number zaroori hai.');
        return;
      }
    }
    setCustomerError(null);

    try {
      const updated = await updateStatus.mutateAsync({
        invoiceId: invoice.id,
        payment_status: targetStatus,
        payment_mode: selectedMode,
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
        <VehicleDetailsSheet
        visible={vehicleSheetOpen}
        initial={vehicleInfo}
        isMechanic={vertical.key === 'mechanic'}
        onClose={() => setVehicleSheetOpen(false)}
        onSave={(info) => {
          setVehicleInfo(info);
          if (info?.driver_name && !customerName.trim()) setCustomerName(info.driver_name);
          if (info?.driver_phone && !customerPhone.trim()) setCustomerPhone(info.driver_phone);
        }}
      />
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
        <VehicleDetailsSheet
        visible={vehicleSheetOpen}
        initial={vehicleInfo}
        isMechanic={vertical.key === 'mechanic'}
        onClose={() => setVehicleSheetOpen(false)}
        onSave={(info) => {
          setVehicleInfo(info);
          if (info?.driver_name && !customerName.trim()) setCustomerName(info.driver_name);
          if (info?.driver_phone && !customerPhone.trim()) setCustomerPhone(info.driver_phone);
        }}
      />
    </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Header title={`${vertical.billTitle} Ready`} showBackButton />

      <ScrollView contentContainerStyle={normalScrollStyle} keyboardShouldPersistTaps="handled">
        <AppContainer className="gap-4 pt-4">
          {/* Soft Emerald Ready Strip */}
          <View className="flex-row items-center justify-between rounded-2xl border border-primary/20 bg-emerald-soft p-4">
            <View className="flex-1 flex-row items-center gap-3 pr-2">
              <Ionicons name="checkmark-circle" size={28} color={colors.successDark} />
              <View className="min-w-0 flex-1">
                <Text
                  size="p2"
                  className="font-bold text-foreground"
                  style={{ fontVariant: ['tabular-nums'] }}>
                  Cash Memo {invoice.invoice_number}
                </Text>
                <Text size="c1" variant="muted">
                  {invoice.items.length} item(s) •{' '}
                  {Number(invoice.tax_amount) > 0 ? 'Tax included' : 'Non-GST Bill'}
                </Text>
              </View>
            </View>
            <MoneyText amount={invoice.total_amount} size="h4" className="font-bold text-foreground" />
          </View>

          {/* Single Clean Payment Status Selector (no duplicate Udhar row!) */}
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
                    setCustomerError(null);
                    if (s.key === 'pending') setSelectedMode('udhar');
                    else if (selectedMode === 'udhar') setSelectedMode('upi');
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

          {/* Payment Mode Selector (shown only for Paid / Partial) */}
          {checkoutStatus !== 'pending' ? (
            <View className="flex-row gap-2.5">
              {PAYMENT_MODES.map((m) => {
                const active = selectedMode === m.key;
                return (
                  <Pressable
                    key={m.key}
                    onPress={() => {
                      setSelectedMode(m.key);
                      setCustomerError(null);
                    }}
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

          {/* Customer Details (Optional for Cash/UPI, REQUIRED for Udhar/Partial!) */}
          <View
            className={cn(
              'gap-3 rounded-2xl border p-4',
              requiresCustomer ? 'border-warning bg-warning-soft/40' : 'border-border bg-card'
            )}>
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
                  {requiresCustomer ? 'Required for Udhar' : 'Optional'}
                </Text>
              </View>
            </View>

            {customerError ? (
              <View className="flex-row items-center gap-2 rounded-xl border border-error/40 bg-error-soft px-3 py-2">
                <Ionicons name="alert-circle-outline" size={16} color={colors.error} />
                <Text size="c1" className="flex-1 font-semibold text-error-dark dark:text-error">
                  {customerError}
                </Text>
              </View>
            ) : null}

            <Input
              value={customerName}
              onChangeText={(txt) => {
                setCustomerName(txt);
                if (customerError) setCustomerError(null);
              }}
              placeholder={requiresCustomer ? 'Customer name *' : 'Customer name (optional)'}
              leftIcon="person-outline"
              error={Boolean(customerError && !customerName.trim())}
            />

            <Input
              value={customerPhone}
              onChangeText={(txt) => {
                setCustomerPhone(txt);
                if (customerError) setCustomerError(null);
              }}
              placeholder={requiresCustomer ? '10-digit mobile *' : 'Mobile number (optional)'}
              keyboardType="phone-pad"
              maxLength={14}
              leftIcon="call-outline"
              error={Boolean(customerError && customerPhone.replace(/\D/g, '').length < 10)}
            />

            {vertical.supportsVehicleDetails ? (
              <Pressable
                onPress={() => setVehicleSheetOpen(true)}
                className="flex-row items-center justify-between rounded-xl border border-primary/30 bg-emerald-soft px-3.5 py-2.5 active:opacity-80">
                <View className="min-w-0 flex-1 flex-row items-center gap-2 pr-2">
                  <Ionicons name="bus-outline" size={16} color={colors.primary} />
                  <Text size="c1" numberOfLines={1} className="font-bold text-primary">
                    {vehicleInfo?.vehicle_number
                      ? `${vehicleInfo.vehicle_number}${vehicleInfo.odometer_km ? ` • ${vehicleInfo.odometer_km} km` : ''}`
                      : '+ Add Vehicle / Bus Details'}
                  </Text>
                </View>
                <Text size="c1" className="font-bold text-primary">
                  {vehicleInfo ? 'Edit' : 'Add'}
                </Text>
              </Pressable>
            ) : null}
          </View>

          {/* Dual QR Tabs */}
          <View className="flex-row rounded-2xl border border-border bg-muted p-1">
            {([
              { key: 'upi', label: 'Pay via UPI', icon: 'wallet-outline' as const },
              { key: 'smart_qr', label: 'Smart Invoice QR', icon: 'qr-code-outline' as const },
            ] as const).map((t) => {
              const active = qrTab === t.key;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => setQrTab(t.key)}
                  className={cn(
                    'min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl active:opacity-80',
                    active && 'bg-secondary'
                  )}>
                  <Ionicons
                    name={t.icon}
                    size={16}
                    color={active ? colors.highlight : colors.mutedForeground}
                  />
                  <Text
                    size="p2"
                    className={cn('font-semibold', active ? 'text-white' : 'text-muted-foreground')}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Real Scannable QR Code Card */}
          <View className="items-center rounded-2xl border border-border bg-card p-5">
            {(() => {
              const qrValue =
                qrTab === 'upi'
                  ? invoice.upi_uri ?? ''
                  : invoice.qr?.qr_content ||
                    invoice.qr?.preview_url ||
                    `${BRAND_CONFIG.invoicePreviewBaseUrl}/${invoice.id}`;

              if (!qrValue) {
                return (
                  <View className="mb-3 h-48 w-48 items-center justify-center rounded-2xl border border-dashed border-border bg-muted px-4">
                    <Ionicons name="qr-code-outline" size={56} color={colors.mutedForeground} />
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
                    size={168}
                    color={colors.secondary}
                    backgroundColor="#FFFFFF"
                    ecl="M"
                  />
                </View>
              );
            })()}
            <Text size="c1" variant="muted" className="text-center">
              {qrTab === 'upi'
                ? invoice.upi_uri
                  ? 'Scan using GPay, PhonePe, or Paytm'
                  : 'Shop UPI ID not configured yet'
                : invoice.qr?.preview_url ?? `${BRAND_CONFIG.invoicePreviewBaseUrl}/${invoice.id}`}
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
            label={selectedMode === 'udhar' || checkoutStatus === 'pending' ? 'Save Udhar' : checkoutStatus === 'partial' ? 'Save Partial' : 'Mark Paid'}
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
          if (info?.driver_phone && !customerPhone.trim()) setCustomerPhone(info.driver_phone);
        }}
      />
    </ScreenContainer>
  );
};
