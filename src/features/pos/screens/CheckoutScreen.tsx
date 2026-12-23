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
import { useInvoice } from '@/features/pos/api/useBillingApi';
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
  const invoice = query.data;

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
        <AppContainer className="gap-5 pt-3">
          {/* Ready Banner */}
          <View className="items-center rounded-3xl bg-secondary p-5">
            <View className="mb-2 rounded-full bg-highlight px-3 py-1">
              <Text size="c1" className="font-bold text-highlight-foreground">
                {invoice.invoice_number} Ready
              </Text>
            </View>
            <MoneyText amount={invoice.total_amount} size="h2" className="font-bold text-white" />
            <Text size="c1" className="mt-1 text-white/75">
              {invoice.items.length} item(s) • Tax included
            </Text>
          </View>

          {/* Dual QR Tabs */}
          <View className="flex-row rounded-2xl border border-border bg-muted p-1">
            {([
              { key: 'upi', label: 'Pay via UPI' },
              { key: 'smart_qr', label: 'Smart Invoice QR' },
            ] as const).map((t) => {
              const active = qrTab === t.key;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => setQrTab(t.key)}
                  className={cn(
                    'min-h-11 flex-1 items-center justify-center rounded-xl active:opacity-80',
                    active && 'bg-card'
                  )}>
                  <Text
                    size="p2"
                    className={cn('font-semibold', active ? 'text-foreground' : 'text-muted-foreground')}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* QR Payload Slot (rendered with react-native-qrcode-svg in Step 4 integration) */}
          <View className="items-center rounded-3xl border border-border bg-card p-6">
            <View className="mb-3 h-44 w-44 items-center justify-center rounded-2xl border border-dashed border-border bg-muted">
              <Ionicons name="qr-code-outline" size={64} color={colors.foreground} />
              <Text size="c1" variant="muted" className="mt-2">
                {qrTab === 'upi' ? 'Dynamic UPI QR' : 'Smart JSON QR v1.0'}
              </Text>
            </View>
            <Text size="c1" variant="muted" className="text-center">
              {qrTab === 'upi'
                ? invoice.upi_uri
                  ? 'Scan using GPay, PhonePe, or Paytm'
                  : 'Add shop UPI ID in Settings to enable instant UPI QR'
                : `Encrypted • ${invoice.qr?.preview_url ?? 'Offline QR ready'}`}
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
                    active ? 'border-primary bg-primary/10' : 'border-border bg-card'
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

          {/* Secondary Share/Print/PDF Actions */}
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
          onPress={onDoneNewBill}
          className="min-h-14 items-center justify-center rounded-2xl bg-highlight px-6 active:opacity-80">
          <Text size="p1" className="font-bold text-highlight-foreground">
            Mark Paid &amp; New Bill
          </Text>
        </Pressable>
      </ScreenFooter>
    </ScreenContainer>
  );
};
