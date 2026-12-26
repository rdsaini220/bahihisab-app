import React, { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { MoneyText } from '@/components/pos/MoneyText';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { toast } from '@/components/primitives/toast';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { AmbientLeafGradient } from '@/components/ui/decorations/AmbientLeafGradient';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import {
  useCheckoutSubscription,
  useMySubscription,
  useSubscriptionPlans,
  useValidateCoupon,
} from '@/features/subscriptions/api/useSubscriptionsApi';
import { cn } from '@/utils/cn';

interface PlanPriceRow {
  id: string;
  duration_months: number;
  base_price?: string;
  discount_percent?: string;
  final_price: string;
  effective_monthly: string;
  gst_percent: string;
}

interface PlanFeatureRow {
  code: string;
  name: string;
  value_type: string;
  is_enabled: boolean;
  limit_value?: number | null;
}

interface PlanRow {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  prices?: PlanPriceRow[];
  features?: PlanFeatureRow[];
}

const DURATION_OPTIONS = [1, 3, 6, 9, 12];

function formatFeatureLabel(f: PlanFeatureRow): string {
  if (f.value_type === 'limit' && typeof f.limit_value === 'number') {
    return f.limit_value < 0 ? `Unlimited ${f.name}` : `Up to ${f.limit_value} ${f.name}`;
  }
  return f.name;
}

export const SubscriptionScreen: React.FC = () => {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const plansQuery = useSubscriptionPlans();
  const meQuery = useMySubscription();
  const checkout = useCheckoutSubscription();
  const validateCoupon = useValidateCoupon();

  const [couponCode, setCouponCode] = useState('');
  const [couponStatus, setCouponStatus] = useState<string | null>(null);
  const [selectedDuration, setSelectedDuration] = useState<number>(12);
  const [selectedPriceId, setSelectedPriceId] = useState<string | null>(null);

  const plans = (plansQuery.data ?? []) as unknown as PlanRow[];
  const activePlanCode = String(meQuery.data?.plan_code ?? 'free').toLowerCase();
  const activePlanName = String(meQuery.data?.plan_name ?? meQuery.data?.plan_code ?? 'Free');
  const billsUsed = Number(meQuery.data?.monthly_bills_used ?? 0);
  const billsLimit = meQuery.data?.monthly_bills_limit as number | null | undefined;
  const quotaPct = billsLimit && billsLimit > 0 ? Math.min(100, (billsUsed / billsLimit) * 100) : 0;

  const firstPaidPriceId = plans
    .flatMap((p) => p.prices ?? [])
    .find((pr) => pr.duration_months === selectedDuration && Number(pr.final_price) > 0)?.id ??
    plans.flatMap((p) => p.prices ?? []).find((pr) => pr.duration_months > 0)?.id;

  const dividerColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';

  const handleApplyCoupon = async () => {
    const clean = couponCode.trim().toUpperCase();
    if (!clean) return;
    if (!firstPaidPriceId) {
      toast.info('Please wait for plans to load first.');
      return;
    }
    setCouponStatus(null);
    try {
      const res = await validateCoupon.mutateAsync({
        code: clean,
        plan_price_id: selectedPriceId ?? firstPaidPriceId,
      });
      const discount = res.discount_amount ?? res.discount_value ?? '';
      setCouponStatus(
        discount ? `Coupon ${clean} applied — save ₹${String(discount)}` : `Coupon ${clean} applied`
      );
      toast.success('Coupon applied');
    } catch {
      setCouponStatus(null);
    }
  };

  const handleCheckout = async (priceId: string) => {
    setSelectedPriceId(priceId);
    try {
      const result = await checkout.mutateAsync({
        plan_price_id: priceId,
        coupon_code: couponCode.trim().toUpperCase() || null,
      });
      toast.success(`Order created (${result.gateway_order_id}) — ₹${result.total_paid}`);
    } catch {
      // Handled by hook toast
    } finally {
      setSelectedPriceId(null);
    }
  };

  const canApplyCoupon = couponCode.trim().length > 0 && !validateCoupon.isPending;

  return (
    <ScreenContainer>
      <Header title={t('subscription.title')} showBackButton />

      <ScrollView
        contentContainerStyle={normalScrollStyle}
        refreshControl={
          <RefreshControl
            refreshing={plansQuery.isRefetching || meQuery.isRefetching}
            onRefresh={() => {
              void plansQuery.refetch();
              void meQuery.refetch();
            }}
            colors={[colors.primary]}
            tintColor={isDark ? colors.white : colors.primary}
          />
        }>
        <AppContainer className="gap-4 pt-3">
          {/* Active Plan Hero Card — signature deep-forest gradient */}
          <View className="relative overflow-hidden rounded-2xl border border-secondary bg-secondary p-4">
            <AmbientLeafGradient variant="forest" />
            <View className="flex-row items-center justify-between">
              <View>
                <Text size="c1" className="font-semibold text-white/75">
                  {t('subscription.activePlan')}
                </Text>
                <Text size="h2" className="mt-0.5 font-bold text-white">
                  {activePlanName}
                </Text>
              </View>
              {typeof billsLimit === 'number' && billsLimit > 0 ? (
                <View className="rounded-full border border-white/15 bg-white/10 px-3 py-1">
                  <Text
                    size="c1"
                    className="font-bold text-highlight"
                    style={{ fontVariant: ['tabular-nums'] }}>
                    {billsUsed} / {billsLimit} bills
                  </Text>
                </View>
              ) : (
                <View className="rounded-full border border-white/15 bg-white/10 px-3 py-1">
                  <Text size="c1" className="font-bold text-highlight">
                    {t('subscription.activeBadge')}
                  </Text>
                </View>
              )}
            </View>
            {typeof billsLimit === 'number' && billsLimit > 0 && (
              <View className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/15">
                <View
                  className="h-full rounded-full bg-highlight"
                  style={{ width: `${quotaPct}%` }}
                />
              </View>
            )}
            <Text size="c1" className="mt-2.5 text-white/75">
              {t('subscription.safeNote')}
            </Text>
          </View>

          {/* Clean Segmented Billing Cycle Selector */}
          <View className="flex-row rounded-xl border border-border/80 bg-muted p-1">
            {DURATION_OPTIONS.map((m) => {
              const active = selectedDuration === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setSelectedDuration(m)}
                  className={cn(
                    'min-h-10 flex-1 items-center justify-center rounded-lg active:opacity-80',
                    active ? 'bg-secondary' : 'bg-transparent'
                  )}>
                  <Text
                    size="c1"
                    className={cn(
                      'font-bold',
                      active ? 'text-highlight' : 'text-muted-foreground'
                    )}>
                    {m}M
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Compact Promo Coupon Input */}
          <View className="gap-1.5">
            <View className="flex-row items-stretch gap-2">
              <View className="flex-1">
                <Input
                  value={couponCode}
                  onChangeText={(v) => {
                    setCouponCode(v.toUpperCase());
                    setCouponStatus(null);
                  }}
                  autoCapitalize="characters"
                  leftIcon="pricetag-outline"
                  placeholder={t('subscription.couponPlaceholder')}
                  className="h-13 rounded-xl bg-muted/40"
                />
              </View>
              <Pressable
                onPress={() => void handleApplyCoupon()}
                disabled={!canApplyCoupon}
                className={cn(
                  'h-13 items-center justify-center rounded-xl px-5 active:opacity-80',
                  canApplyCoupon ? 'bg-secondary' : 'border border-border bg-muted'
                )}>
                <Text
                  size="l1"
                  className={cn(
                    'font-bold',
                    canApplyCoupon ? 'text-highlight' : 'text-muted-foreground'
                  )}>
                  {validateCoupon.isPending ? '...' : t('common.apply')}
                </Text>
              </Pressable>
            </View>
            {couponStatus ? (
              <View className="ml-1 flex-row items-center gap-1">
                <Ionicons name="checkmark-circle" size={14} color={colors.primary} />
                <Text size="c1" variant="primary" className="font-semibold">
                  {couponStatus}
                </Text>
              </View>
            ) : null}
          </View>

          {plansQuery.isLoading ? (
            <LoadingState />
          ) : plansQuery.isError ? (
            <EmptyState
              type="error"
              title="Failed to load plans"
              description={plansQuery.error?.message || 'Retry shortly.'}
              actionLabel="Retry"
              onAction={() => plansQuery.refetch()}
            />
          ) : (
            plans.map((plan) => {
              const code = plan.code.toLowerCase();
              const isFree = code === 'free';
              const isPro = code === 'pro';
              const isCurrent = activePlanCode === code;
              const priceRow = isFree
                ? (plan.prices ?? []).find((pr) => pr.duration_months === 0)
                : (plan.prices ?? []).find((pr) => pr.duration_months === selectedDuration);
              const isBuying = Boolean(priceRow && checkout.isPending && selectedPriceId === priceRow.id);
              const discountPct = Number(priceRow?.discount_percent ?? 0);
              const gstNum = Number(priceRow?.gst_percent ?? 18);
              const enabledFeatures = (plan.features ?? []).filter((f) => f.is_enabled).slice(0, 4);

              return (
                <View
                  key={plan.id}
                  className={cn(
                    'overflow-hidden rounded-2xl bg-card p-4',
                    isPro ? 'border-2 border-primary' : 'border border-border/80'
                  )}>
                  {/* Header Row: Name + Highlight Pill */}
                  <View className="flex-row items-start justify-between gap-2">
                    <View className="min-w-0 flex-1">
                      <View className="flex-row items-center gap-2">
                        <Text size="s1" className="font-bold text-foreground">
                          {plan.name}
                        </Text>
                        {isPro ? (
                          <View className="rounded-full bg-primary px-2.5 py-0.5">
                            <Text size="c1" className="font-bold text-white">
                              {t('subscription.popular')}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      {plan.description ? (
                        <Text size="c1" variant="muted" className="mt-0.5">
                          {plan.description}
                        </Text>
                      ) : null}
                    </View>

                    {isCurrent ? (
                      <View className="rounded-full border border-primary/25 bg-emerald-soft px-2.5 py-0.5">
                        <Text size="c1" variant="primary" className="font-bold">
                          {t('subscription.current')}
                        </Text>
                      </View>
                    ) : discountPct > 0 ? (
                      <View className="rounded-full bg-highlight/25 px-2.5 py-0.5">
                        <Text size="c1" className="font-bold text-secondary dark:text-highlight">
                          {t('subscription.savePct', { pct: Math.round(discountPct) })}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Crisp Direct Price Row */}
                  <View className="mt-3 flex-row items-baseline gap-1.5">
                    {isFree ? (
                      <>
                        <Text size="h2" className="font-bold text-foreground">
                          ₹0
                        </Text>
                        <Text size="c1" variant="muted">
                          {t('subscription.forever')}
                        </Text>
                      </>
                    ) : priceRow ? (
                      <>
                        <MoneyText
                          amount={priceRow.final_price}
                          size="h2"
                          decimals={0}
                          className="font-bold text-foreground"
                        />
                        <Text size="c1" variant="muted">
                          / {priceRow.duration_months} mo
                        </Text>
                        {Number(priceRow.effective_monthly) > 0 ? (
                          <Text size="c1" variant="primary" className="ml-auto font-semibold">
                            ~₹{Math.round(Number(priceRow.effective_monthly))}/mo
                          </Text>
                        ) : null}
                      </>
                    ) : null}
                  </View>
                  {!isFree && priceRow ? (
                    <Text size="c1" variant="muted" className="mt-0.5">
                      + {gstNum}% GST • Billed for {priceRow.duration_months} month{priceRow.duration_months > 1 ? 's' : ''}
                    </Text>
                  ) : null}

                  {/* Real API Plan Features */}
                  {enabledFeatures.length > 0 ? (
                    <View
                      className="mt-3 gap-1.5 pt-3"
                      style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: dividerColor }}>
                      {enabledFeatures.map((feat) => (
                        <View key={feat.code} className="flex-row items-center gap-2">
                          <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
                          <Text size="c1" className="flex-1 text-foreground">
                            {formatFeatureLabel(feat)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {/* Action CTA */}
                  {isCurrent ? (
                    <View className="mt-3.5 min-h-11 items-center justify-center rounded-xl border border-border bg-muted">
                      <Text size="l1" variant="muted" className="font-bold">
                        {t('subscription.currentPlanBtn')}
                      </Text>
                    </View>
                  ) : priceRow && !isFree ? (
                    <Pressable
                      onPress={() => void handleCheckout(priceRow.id)}
                      disabled={checkout.isPending}
                      className={cn(
                        'mt-3.5 min-h-11 flex-row items-center justify-center gap-1.5 rounded-xl px-4 active:opacity-85',
                        isPro ? 'bg-secondary' : 'bg-primary'
                      )}>
                      {isBuying ? (
                        <ActivityIndicator size="small" color={isPro ? colors.highlight : '#FFFFFF'} />
                      ) : (
                        <>
                          <Text size="l1" className="font-bold text-white">
                            {t('subscription.choosePlan', { name: plan.name })}
                          </Text>
                          <Ionicons
                            name="arrow-forward"
                            size={15}
                            color={isPro ? colors.highlight : '#FFFFFF'}
                          />
                        </>
                      )}
                    </Pressable>
                  ) : null}
                </View>
              );
            })
          )}

          {/* Reassurance Footer */}
          <View className="flex-row items-center justify-center gap-1.5 pb-2">
            <Ionicons name="shield-checkmark-outline" size={14} color={colors.primary} />
            <Text size="c1" variant="muted" className="font-medium">
              {t('subscription.footerNote')}
            </Text>
          </View>
        </AppContainer>
      </ScrollView>
    </ScreenContainer>
  );
};
