import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { MoneyText } from '@/components/pos/MoneyText';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { toast } from '@/components/primitives/toast';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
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
  final_price: string;
  effective_monthly: string;
  gst_percent: string;
}

interface PlanRow {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  prices?: PlanPriceRow[];
}

export const SubscriptionScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const plansQuery = useSubscriptionPlans();
  const meQuery = useMySubscription();
  const checkout = useCheckoutSubscription();
  const validateCoupon = useValidateCoupon();

  const [couponCode, setCouponCode] = useState('');
  const [couponStatus, setCouponStatus] = useState<string | null>(null);
  const [selectedPriceId, setSelectedPriceId] = useState<string | null>(null);

  const plans = (plansQuery.data ?? []) as unknown as PlanRow[];
  const activePlanName = String(meQuery.data?.plan_name ?? meQuery.data?.plan_code ?? 'Free');
  const firstPaidPriceId = plans
    .flatMap((p) => p.prices ?? [])
    .find((pr) => pr.duration_months > 0)?.id;

  const handleApplyCoupon = async () => {
    const clean = couponCode.trim().toUpperCase();
    if (!clean) return;
    if (!firstPaidPriceId) {
      toast.info('Select or wait for plans to load first.');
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
        discount ? `Coupon ${clean} applied (Save ₹${String(discount)})` : `Coupon ${clean} valid!`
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

  return (
    <ScreenContainer>
      <Header title="Subscription & Plan" showBackButton />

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
        <AppContainer className="gap-5 pt-3">
          {/* Current Plan Banner */}
          <View className="rounded-3xl bg-secondary p-5">
            <Text size="c1" className="text-highlight">
              Active Plan
            </Text>
            <Text size="h3" className="mt-1 font-bold text-white">
              {activePlanName}
            </Text>
            <Text size="c1" className="mt-1 text-white/75">
              Your bills &amp; stock data are never deleted on plan expiry.
            </Text>
          </View>

          {/* Optional Coupon with Live Validation */}
          <View className="gap-1.5">
            <Text size="l1" className="font-semibold text-foreground">
              Promo Coupon (Optional)
            </Text>
            <View className="flex-row items-center gap-2">
              <TextInput
                value={couponCode}
                onChangeText={(v) => {
                  setCouponCode(v.toUpperCase());
                  setCouponStatus(null);
                }}
                autoCapitalize="characters"
                placeholder="Enter coupon code"
                placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
                className="min-h-12 flex-1 rounded-2xl border border-border bg-muted px-4 text-sm text-foreground"
              />
              <Pressable
                onPress={() => void handleApplyCoupon()}
                disabled={!couponCode.trim() || validateCoupon.isPending}
                className={`min-h-12 items-center justify-center rounded-2xl bg-secondary px-4 active:opacity-80 ${
                  !couponCode.trim() ? 'opacity-50' : ''
                }`}>
                <Text size="c1" className="font-bold text-highlight">
                  {validateCoupon.isPending ? '...' : 'Apply'}
                </Text>
              </Pressable>
            </View>
            {couponStatus && (
              <Text size="c1" className="font-semibold text-success-dark">
                ✓ {couponStatus}
              </Text>
            )}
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
            plans.map((plan) => (
              <View key={plan.id} className="gap-3 rounded-2xl border border-border bg-card p-4">
                <View>
                  <Text size="s2" className="font-bold text-foreground">
                    {plan.name}
                  </Text>
                  {plan.description && (
                    <Text size="c1" variant="muted" className="mt-0.5">
                      {plan.description}
                    </Text>
                  )}
                </View>

                <View className="gap-2">
                  {(plan.prices ?? [])
                    .filter((pr) => pr.duration_months > 0)
                    .map((pr) => {
                      const isBuying = checkout.isPending && selectedPriceId === pr.id;
                      return (
                        <View
                          key={pr.id}
                          className={cn(
                            'flex-row items-center justify-between rounded-xl border border-border bg-muted p-3'
                          )}>
                          <View>
                            <Text
                              size="p2"
                              className="font-bold text-foreground"
                              style={{ fontVariant: ['tabular-nums'] }}>
                              {pr.duration_months} Month{pr.duration_months > 1 ? 's' : ''}
                            </Text>
                            <View className="flex-row items-center gap-1">
                              <MoneyText amount={pr.final_price} size="c1" variant="muted" />
                              <Text size="c1" variant="muted">
                                + {pr.gst_percent}% GST
                              </Text>
                            </View>
                          </View>
                          <Button
                            label="Choose"
                            className="h-10 px-4"
                            loading={isBuying}
                            disabled={checkout.isPending}
                            onPress={() => void handleCheckout(pr.id)}
                          />
                        </View>
                      );
                    })}
                </View>
              </View>
            ))
          )}
        </AppContainer>
      </ScrollView>
    </ScreenContainer>
  );
};
