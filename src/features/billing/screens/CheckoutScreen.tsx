import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MoneyText } from '@/components/pos/MoneyText';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useInvoice, useUpdatePaymentStatus } from '@/features/billing/api/useBillingApi';
import type { PaymentMode } from '@/types/pos';
import { cn } from '@/utils/cn';

type QrTab = 'upi' | 'smart_qr';

interface CheckoutScreenProps {
  invoiceId: string;
  onShareWhatsApp: (invoiceId: string) => void;
  onPrintThermal: (invoiceId: string) => void;
  onDownloadReceipt: (invoiceId: string) => void;
  onDoneNewBill: () => void;
}

const PAYMENT_MODES: Array<{ key: PaymentMode; label: string }> = [
  { key: 'upi', label: 'UPI' },
  { key: 'cash', label: 'Cash' },
  { key: 'udhar', label: 'Udhar' },
];

export const CheckoutScreen: React.FC<CheckoutScreenProps> = ({
  invoiceId,
  onShareWhatsApp,
  onPrintThermal,
  onDownloadReceipt,
  onDoneNewBill,
}) => {
  const { colors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const [qrTab, setQrTab] = useState<QrTab>('upi');
  const [selectedMode, setSelectedMode] = useState<PaymentMode>('upi');

  const query = useInvoice(invoiceId);
  const updateStatus = useUpdatePaymentStatus();
  const invoice = query.data;

  const handleMarkPaidAndNewBill = async () => {
    if (invoice && invoice.payment_status !== 'paid') {
      try {
        await updateStatus.mutateAsync({
          invoiceId: invoice.id,
          payment_status: selectedMode === 'udhar' ? 'pending' : 'paid',
        });
      } catch {
        // Proceed even if offline; sync handles state later
      }
    }
    onDoneNewBill();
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
        <EmptyState
          type="error"
          title="Invoice not found"
          description={query.error?.message || 'Unable to load invoice details.'}
          actionLabel="Retry"
          onAction={() => query.refetch()}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Header title="Invoice Ready" showBackButton />

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-4 pt-3">
          {/* Soft Emerald Ready Strip (matches HTML #6) */}
          <View className="flex-row items-center justify-between rounded-2xl border border-primary/20 bg-emerald-soft p-4">
            <View className="flex-1 flex-row items-center gap-3 pr-2">
              <Ionicons name="checkmark-circle" size={28} color={colors.successDark} />
              <View className="min-w-0 flex-1">
                <Text
                  size="p2"
                  className="font-bold text-foreground"
                  style={{ fontVariant: ['tabular-nums'] }}>
                  {invoice.invoice_number} Ready
                </Text>
                <Text size="c1" variant="muted">
                  {invoice.items.length} item(s) • Tax included
                </Text>
              </View>
            </View>
            <MoneyText amount={invoice.total_amount} size="h4" className="font-bold text-foreground" />
          </View>

          {/* Dual QR Tabs (Active #07382D with #A3E635 icon) */}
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
                    'min-h-12 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl active:opacity-80',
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

          {/* QR Payload Card */}
          <View className="items-center rounded-3xl border border-border bg-card p-6">
            <View className="mb-3 h-48 w-48 items-center justify-center rounded-2xl border border-dashed border-border bg-muted">
              <Ionicons name="qr-code-outline" size={84} color={colors.secondary} />
              <Text size="c1" variant="muted" className="mt-2 font-semibold">
                {qrTab === 'upi' ? 'Dynamic UPI QR' : 'Smart JSON QR v1.0'}
              </Text>
            </View>
            <View className="mb-2 flex-row items-center gap-1 rounded-full bg-emerald-soft px-3 py-1">
              <Ionicons name="shield-checkmark" size={14} color={colors.successDark} />
              <Text size="c1" className="font-semibold text-success-dark">
                {qrTab === 'upi' ? 'Instant Settlement' : 'Encrypted & Verified'}
              </Text>
            </View>
            <Text size="c1" variant="muted" className="text-center">
              {qrTab === 'upi'
                ? invoice.upi_uri
                  ? 'Scan using GPay, PhonePe, or Paytm'
                  : 'Add shop UPI ID in Settings to enable instant UPI QR'
                : invoice.qr?.preview_url ?? 'Offline Smart QR ready to scan'}
            </Text>
          </View>

          {/* Payment Mode Selector */}
          <View className="flex-row gap-2.5">
            {PAYMENT_MODES.map((m) => {
              const active = selectedMode === m.key;
              return (
                <Pressable
                  key={m.key}
                  onPress={() => setSelectedMode(m.key)}
                  className={cn(
                    'min-h-12 flex-1 items-center justify-center rounded-2xl border active:opacity-80',
                    active ? 'border-primary bg-emerald-soft' : 'border-border bg-card'
                  )}>
                  <Text
                    size="p2"
                    className={cn('font-bold', active ? 'text-primary' : 'text-foreground')}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Share / Print / PDF */}
          <View className="flex-row gap-2.5">
            <Button
              variant="outline"
              label="WhatsApp"
              className="flex-1 px-3"
              onPress={() => onShareWhatsApp(invoice.id)}
            />
            <Button
              variant="outline"
              label="Print"
              className="flex-1 px-3"
              onPress={() => onPrintThermal(invoice.id)}
            />
            <Button
              variant="outline"
              label="PDF"
              className="flex-1 px-3"
              onPress={() => onDownloadReceipt(invoice.id)}
            />
          </View>
        </AppContainer>
      </ScrollView>

      <ScreenFooter variant="card">
        <Pressable
          onPress={handleMarkPaidAndNewBill}
          disabled={updateStatus.isPending}
          className="min-h-14 items-center justify-center rounded-2xl bg-highlight px-6 active:opacity-80">
          <Text size="p1" className="font-bold text-highlight-foreground">
            {updateStatus.isPending ? 'Updating...' : 'Mark Paid & New Bill'}
          </Text>
        </Pressable>
      </ScreenFooter>
    </ScreenContainer>
  );
};
