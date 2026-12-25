import React, { useRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { InvoiceActionButtons } from '@/components/pos/InvoiceActionButtons';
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
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { useInvoice } from '../api/useBillingApi';
import { SaleInvoiceBahiKhataView } from '../components/SaleInvoiceBahiKhataView';
import { shareInvoiceAsImageWithText } from '../utils/shareInvoiceImage';
import { cn } from '@/utils/cn';

interface InvoiceDetailScreenProps {
  invoiceId: string;
  onBack: () => void;
  onEditOrCollect: (invoiceId: string) => void;
  onOpenParty?: (partyId: string) => void;
  onShareWhatsApp: (invoiceId: string) => void;
  onPrint: (invoiceId: string) => void;
  onDownloadPdf: (invoiceId: string) => void;
}

export const InvoiceDetailScreen: React.FC<InvoiceDetailScreenProps> = ({
  invoiceId,
  onBack,
  onEditOrCollect,
  onOpenParty,
  onShareWhatsApp,
  onPrint,
  onDownloadPdf,
}) => {
  const { colors } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const query = useInvoice(invoiceId);
  const invoice = query.data;
  const captureRef = useRef<View | null>(null);

  if (query.isLoading) {
    return (
      <ScreenContainer>
        <Header title="Invoice Details" onBackPress={onBack} />
        <LoadingState />
      </ScreenContainer>
    );
  }

  if (query.isError || !invoice) {
    return (
      <ScreenContainer>
        <Header title="Invoice Details" onBackPress={onBack} />
        <AppContainer className="pt-4">
          <EmptyState
            type="error"
            title="Invoice not found"
            description={query.error?.message || 'Unable to load invoice details.'}
            actionLabel="Retry"
            onAction={() => void query.refetch()}
          />
        </AppContainer>
      </ScreenContainer>
    );
  }

  const isPaid = invoice.payment_status === 'paid';
  const isVoid = invoice.payment_status === 'void';
  const due = Number(invoice.due_amount ?? 0);

  return (
    <ScreenContainer>
      <Header
        title={`Bill #${invoice.invoice_number}`}
        onBackPress={onBack}
        rightActions={
          !isVoid ? (
            <Pressable
              onPress={() => onEditOrCollect(invoice.id)}
              hitSlop={6}
              className="rounded-full bg-muted px-3 py-1.5 active:opacity-75">
              <Text size="c1" className="font-bold text-foreground">
                Edit
              </Text>
            </Pressable>
          ) : undefined
        }
      />

      <ScrollView contentContainerStyle={normalScrollStyle} showsVerticalScrollIndicator={false}>
        <AppContainer className="gap-4 pt-4">
          {/* Status Summary Strip */}
          <View
            className={cn(
              'flex-row items-center justify-between rounded-2xl border p-4',
              isPaid
                ? 'border-primary/25 bg-emerald-soft'
                : isVoid
                  ? 'border-error/30 bg-error-soft'
                  : 'border-warning/40 bg-warning-soft'
            )}>
            <View className="min-w-0 flex-1 flex-row items-center gap-3 pr-2">
              <Ionicons
                name={
                  isPaid
                    ? 'checkmark-circle'
                    : isVoid
                      ? 'close-circle'
                      : 'time-outline'
                }
                size={26}
                color={
                  isPaid
                    ? colors.primary
                    : isVoid
                      ? colors.errorDark
                      : colors.warningDark
                }
              />
              <View className="min-w-0 flex-1">
                <Text
                  size="p2"
                  numberOfLines={1}
                  className="font-bold capitalize text-foreground">
                  {invoice.payment_status} • {invoice.payment_mode}
                </Text>
                <Text size="c1" variant="muted" className="mt-0.5">
                  {invoice.items.length} item(s) •{' '}
                  {invoice.created_at ? invoice.created_at.slice(0, 10) : '—'}
                </Text>
              </View>
            </View>
            <View className="items-end">
              <MoneyText
                amount={invoice.total_amount}
                size="h4"
                className="font-bold text-foreground"
              />
              {due > 0 ? (
                <Text
                  size="c1"
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="font-bold text-warning-dark dark:text-warning">
                  Due: ₹{due.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </Text>
              ) : null}
            </View>
          </View>

          {/* Real Styled Bahi-Khata Invoice */}
          <SaleInvoiceBahiKhataView invoice={invoice} shop={activeShop} />

          {/* Customer Ledger Shortcut */}
          {invoice.party_id && onOpenParty ? (
            <Pressable
              onPress={() => onOpenParty(invoice.party_id!)}
              className="flex-row items-center justify-between rounded-2xl border border-border bg-card px-4 py-3.5 active:opacity-80">
              <View className="min-w-0 flex-1 flex-row items-center gap-3 pr-2">
                <View className="h-9 w-9 items-center justify-center rounded-xl bg-emerald-soft">
                  <Ionicons name="book-outline" size={18} color={colors.primary} />
                </View>
                <View className="min-w-0 flex-1">
                  <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
                    {invoice.customer_name || 'Customer'} Khata
                  </Text>
                  <Text size="c1" variant="muted">
                    View full customer statement & payments
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
            </Pressable>
          ) : null}

          {/* Uniform Share / Print / PDF Buttons (GPay-style PNG + Text on WhatsApp!) */}
          <InvoiceActionButtons
            shareLabel="Send Image"
            onShareWhatsApp={() => {
              void shareInvoiceAsImageWithText({
                viewRef: captureRef,
                invoice,
                shop: activeShop,
                fallbackPdfShare: async () => onShareWhatsApp(invoice.id),
              });
            }}
            onPrint={() => onPrint(invoice.id)}
            onDownloadPdf={() => onDownloadPdf(invoice.id)}
          />
        </AppContainer>
      </ScrollView>

      {/* Offscreen crisp white paper clone for GPay-style PNG capture (works in Dark Mode too!) */}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', left: -2000, top: 0, width: 390, backgroundColor: '#FFFFFF', padding: 14 }}
        ref={captureRef}
        collapsable={false}>
        <SaleInvoiceBahiKhataView invoice={invoice} shop={activeShop} forceLightPaper />
      </View>

      <ScreenFooter variant="card">
        {!isPaid && !isVoid ? (
          <Button
            variant="highlight"
            label={due > 0 ? `Collect Payment (₹${due.toLocaleString('en-IN', { maximumFractionDigits: 2 })})` : 'Update Payment Status'}
            onPress={() => onEditOrCollect(invoice.id)}
          />
        ) : (
          <Button variant="highlight" label="Done" onPress={onBack} />
        )}
      </ScreenFooter>
    </ScreenContainer>
  );
};
