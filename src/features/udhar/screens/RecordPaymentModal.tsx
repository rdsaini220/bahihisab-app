import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { Input } from '@/components/ui/atoms/Input';
import { toast } from '@/components/primitives/toast';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useShopStore } from '@/core/store/shop.store';
import { useTheme } from '@/core/hooks/useTheme';
import { buildPaymentReceiptText, openWhatsAppMessage } from '@/utils/whatsapp';
import { useRecordPartyPayment } from '../api/useUdharApi';
import type { LedgerPaymentMode } from '../types';

interface RecordPaymentModalProps {
  partyId: string;
  partyName: string;
  direction: 'in' | 'out';
  currentDue: number;
  phone?: string | null;
  invoiceId?: string;
  purchaseId?: string;
  onClose: () => void;
}

const MODES: Array<{ key: LedgerPaymentMode; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'cash', label: 'Cash', icon: 'cash-outline' },
  { key: 'upi', label: 'UPI', icon: 'qr-code-outline' },
  { key: 'bank', label: 'Bank', icon: 'business-outline' },
];

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  partyId,
  partyName,
  direction,
  currentDue,
  phone,
  invoiceId,
  purchaseId,
  onClose,
}) => {
  const { colors, isDark } = useTheme();
  const { footerBottomPadding } = useSafeAreaPadding();
  const activeShop = useShopStore((s) => s.activeShop);
  const recordPayment = useRecordPartyPayment(partyId);

  const [amountText, setAmountText] = useState(currentDue > 0 ? String(currentDue) : '');
  const [mode, setMode] = useState<LedgerPaymentMode>('upi');
  const [promiseDate, setPromiseDate] = useState('');
  const [note, setNote] = useState('');

  const amountNum = useMemo(() => {
    const cleaned = amountText.replace(/[^0-9.]/g, '');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }, [amountText]);

  const remainingDue = Math.max(0, currentDue - amountNum);

  const quickChips = useMemo(() => {
    const list: Array<{ label: string; value: number }> = [];
    if (currentDue > 500) list.push({ label: '₹500', value: 500 });
    if (currentDue > 0) {
      const half = Math.round(currentDue / 2);
      if (half > 0 && half !== 500) list.push({ label: `₹${half.toLocaleString('en-IN')}`, value: half });
      list.push({ label: `Full ₹${currentDue.toLocaleString('en-IN')}`, value: currentDue });
    }
    return list;
  }, [currentDue]);

  const handleSave = async (sendWhatsApp: boolean) => {
    if (amountNum <= 0) {
      toast.error('Please enter a valid payment amount.');
      return;
    }
    try {
      await recordPayment.mutateAsync({
        direction,
        invoice_id: invoiceId ?? null,
        purchase_id: purchaseId ?? null,
        amount: amountNum.toFixed(2),
        payment_mode: mode,
        note: note.trim() || null,
        next_promise_date: promiseDate.trim() || null,
      });

      if (sendWhatsApp) {
        const msg = buildPaymentReceiptText({
          shopName: activeShop?.name ?? BRAND_CONFIG.name,
          partyName,
          paidAmount: amountNum,
          remainingDue,
          paymentMode: mode,
          direction,
          nextPromiseDate: promiseDate.trim() || null,
        });
        await openWhatsAppMessage(phone, msg);
      }
      onClose();
    } catch {
      // handled by mutation error toast
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ backgroundColor: isDark ? 'rgba(0,0,0,0.78)' : 'rgba(0,0,0,0.55)' }}
      className="flex-1 justify-end">
      <Pressable className="flex-1" onPress={onClose} />
      <View
        style={{ paddingBottom: Math.max(footerBottomPadding, 20) }}
        className="max-h-[88%] rounded-t-3xl border-t border-border bg-card px-5 pt-3">
        <View className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />

        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View className="mb-4 flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text size="h3" className="font-bold text-foreground">
                Record Payment
              </Text>
              <Text size="c1" variant="muted" className="mt-0.5 tabular-nums">
                {direction === 'in' ? 'From' : 'To'} {partyName} • Total Due: ₹
                {currentDue.toLocaleString('en-IN')}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
              <Ionicons name="close" size={20} color={colors.foreground} />
            </Pressable>
          </View>

          {/* Amount Input Card */}
          <View className="mb-4 items-center rounded-2xl border-2 border-primary bg-background px-4 py-4">
            <Text size="c1" variant="muted" className="font-semibold">
              {direction === 'in' ? 'Amount Received' : 'Amount Paid'}
            </Text>
            <View className="mt-2 flex-row items-center">
              <Text size="h2" className="mr-1 font-bold text-secondary dark:text-primary">
                ₹
              </Text>
              <TextInput
                value={amountText}
                onChangeText={setAmountText}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={colors.mutedForeground}
                className="min-w-28 text-center text-3xl font-bold text-foreground tabular-nums"
              />
            </View>

            {quickChips.length > 0 && (
              <View className="mt-3 flex-row flex-wrap justify-center gap-2">
                {quickChips.map((chip) => {
                  const selected = Math.abs(amountNum - chip.value) < 0.01;
                  return (
                    <Pressable
                      key={chip.label}
                      onPress={() => setAmountText(String(chip.value))}
                      className={`rounded-full border px-3.5 py-1.5 ${
                        selected
                          ? 'border-secondary bg-secondary'
                          : 'border-primary/30 bg-emerald-soft'
                      }`}>
                      <Text
                        size="c1"
                        className={`font-bold ${selected ? 'text-white' : 'text-primary'}`}>
                        {chip.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          {/* Payment Mode */}
          <Text size="c1" className="mb-2 font-bold text-foreground">
            Payment Mode
          </Text>
          <View className="mb-4 flex-row gap-2.5">
            {MODES.map((m) => {
              const active = mode === m.key;
              return (
                <Pressable
                  key={m.key}
                  onPress={() => setMode(m.key)}
                  className={`min-h-12 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border ${
                    active ? 'border-primary bg-emerald-soft' : 'border-border bg-background'
                  }`}>
                  <Ionicons
                    name={m.icon}
                    size={16}
                    color={active ? colors.primary : colors.mutedForeground}
                  />
                  <Text
                    size="c1"
                    className={`font-bold ${active ? 'text-primary' : 'text-foreground'}`}>
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Next Promise Date & Note */}
          <View className="mb-4 flex-row gap-2.5">
            <View className="flex-1">
              <Text size="c1" variant="muted" className="mb-1.5 font-semibold">
                Next Promise
              </Text>
              <Input
                value={promiseDate}
                onChangeText={setPromiseDate}
                placeholder="YYYY-MM-DD"
                className="min-h-12"
              />
            </View>
            <View className="flex-1">
              <Text size="c1" variant="muted" className="mb-1.5 font-semibold">
                Note
              </Text>
              <Input
                value={note}
                onChangeText={setNote}
                placeholder="GPay ref"
                className="min-h-12"
              />
            </View>
          </View>

          {/* Remaining Balance Preview */}
          <View className="mb-4 flex-row items-center justify-between rounded-xl bg-warning-soft px-4 py-3">
            <Text size="c1" className="font-semibold text-warning-dark dark:text-warning">
              Remaining Balance after payment
            </Text>
            <Text size="p1" className="font-bold text-warning-dark tabular-nums dark:text-warning">
              ₹{remainingDue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </Text>
          </View>

          {/* Primary Save + WhatsApp */}
          <Pressable
            onPress={() => void handleSave(true)}
            disabled={recordPayment.isPending}
            className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-secondary px-4 active:opacity-85">
            <Ionicons name="checkmark-circle-outline" size={20} color={colors.highlight} />
            <Text size="p2" className="font-bold text-white">
              {recordPayment.isPending ? 'Saving...' : 'Save & Send WhatsApp Receipt'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void handleSave(false)}
            disabled={recordPayment.isPending}
            className="mt-2.5 min-h-10 items-center justify-center rounded-xl active:opacity-70">
            <Text size="c1" className="font-bold text-primary">
              Save Without WhatsApp
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
};
