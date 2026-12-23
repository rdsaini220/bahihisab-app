import React, { memo, useMemo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PieChart } from 'react-native-gifted-charts';
import { Text } from '@/components/ui/atoms/Text';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { EmptyState } from '@/components/feedback/EmptyState';
import { GroupCategoryItem } from '@/features/reports/types';
import { formatCurrency } from '@/utils/currency';
import { CategoryIcon } from '@/features/group-details/components/common/CategoryIcon';
import { colors } from '@/core/theme/colors';
import { useTheme } from '@/core/hooks/useTheme';

const DONUT_PALETTE = [
  colors.primary,
  colors.finance.investment,
  colors.finance.loan,
  colors.finance.expense,
  colors.finance.group,
  colors.finance.settlement,
  colors.finance.subscription,
  colors.finance.emi,
];

interface CategoryRowProps {
  item: GroupCategoryItem;
  totalOutflow: number;
  showYourShare?: boolean;
  onPress?: (item: GroupCategoryItem) => void;
}

const CategoryRow = memo(
  ({ item, totalOutflow, showYourShare = true, onPress }: CategoryRowProps) => {
    const { isDark } = useTheme();
    const percent = totalOutflow > 0 ? Math.round((item.total_amount / totalOutflow) * 100) : 0;
    const displayYourShare = item.your_share;

    const content = (
      <View className="bg-muted/60 mb-1 flex-row items-center rounded-sm px-4 py-3.5">
        {/* Same gray background + gray icon as TransactionListItem standard categories */}
        <View className="mr-3 h-10 w-10 items-center justify-center rounded-xl bg-gray-200 dark:bg-gray-800">
          <CategoryIcon
            icon={item.icon ?? undefined}
            iconType={item.icon_type ?? undefined}
            color={isDark ? colors.gray[200] : colors.gray[700]}
            size={18}
          />
        </View>

        {/* Name + percentage */}
        <View className="flex-1">
          <Text size="p1" className="text-foreground font-bold" numberOfLines={1}>
            {item.category_name}
          </Text>
          <Text size="l2" variant="muted" className="mt-0.5 font-medium">
            {percent}% of total
          </Text>
        </View>

        {/* Amounts */}
        <View className="items-end">
          <Text size="p1" className="text-foreground font-extrabold">
            {formatCurrency(item.total_amount)}
          </Text>
          {showYourShare && (
            <Text size="l2" variant="muted" className="mt-0.5 font-semibold">
              Your: {formatCurrency(displayYourShare)}
            </Text>
          )}
        </View>

        {onPress && (
          <Ionicons
            name="chevron-forward"
            size={16}
            color={isDark ? colors.gray[500] : colors.gray[400]}
            style={{ marginLeft: 8 }}
          />
        )}
      </View>
    );

    if (!onPress) {
      return content;
    }

    return (
      <AppPressable onPress={() => onPress(item)} haptic>
        {content}
      </AppPressable>
    );
  }
);

interface ReportCategoryBreakdownTabProps {
  data: GroupCategoryItem[];
  totalOutflow: number;
  showYourShare?: boolean;
  onSelectCategory?: (category: GroupCategoryItem) => void;
  onTotalPress?: () => void;
}

const ReportCategoryBreakdownTab = ({
  data,
  totalOutflow,
  showYourShare = true,
  onSelectCategory,
  onTotalPress,
}: ReportCategoryBreakdownTabProps) => {
  const { isDark, colors: themeColors } = useTheme();

  const categorySum = useMemo(
    () => data.reduce((acc, item) => acc + (item.total_amount || 0), 0),
    [data]
  );

  const effectiveTotal = categorySum > 0 ? categorySum : totalOutflow;

  const pieData = useMemo(() => {
    return [...data]
      .filter((item) => item.total_amount > 0)
      .sort((a, b) => (b.total_amount || 0) - (a.total_amount || 0))
      .slice(0, 8)
      .map((item, idx) => ({
        value: item.total_amount,
        color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
        text:
          effectiveTotal > 0 ? `${Math.round((item.total_amount / effectiveTotal) * 100)}%` : '0%',
        categoryItem: item,
      }));
  }, [data, effectiveTotal]);

  if (!data || data.length === 0) {
    return (
      <EmptyState
        title="No Category Data"
        description="No category breakdown available for this period. Add categorized transactions to view spending distribution."
        icon="pie-chart-outline"
        className="my-2"
      />
    );
  }

  return (
    <View>
      {/* Section header */}
      <View className="mb-4">
        <Text size="s2" className="text-foreground font-extrabold">
          Category Breakdown
        </Text>
        <Text size="l2" variant="muted" className="mt-0.5 font-medium">
          {data.length} {data.length === 1 ? 'category' : 'categories'}
          {onSelectCategory ? ' · Tap chart or row for transactions' : ''}
        </Text>
      </View>

      {/* Donut Chart Overview (always visible above category list) */}
      {pieData.length > 0 && (
        <View className="bg-muted/40 border-border/40 mb-4 items-center rounded-sm border px-4 py-5">
          <PieChart
            data={pieData}
            donut
            radius={82}
            innerRadius={52}
            innerCircleColor={isDark ? themeColors.dark.card : themeColors.card}
            centerLabelComponent={() => (
              <View className="items-center justify-center px-2">
                <Text size="l2" variant="muted" className="text-[10px] font-semibold uppercase">
                  Total
                </Text>
                <Text size="p2" className="text-foreground mt-0.5 text-center font-black">
                  {formatCurrency(effectiveTotal)}
                </Text>
              </View>
            )}
            onPress={(slice: { categoryItem?: GroupCategoryItem }) => {
              if (slice.categoryItem && onSelectCategory) {
                onSelectCategory(slice.categoryItem);
              }
            }}
          />

          <View className="mt-4 w-full flex-row flex-wrap justify-center gap-2">
            {pieData.map((entry) => (
              <AppPressable
                key={entry.categoryItem.category_id || entry.categoryItem.category_name}
                onPress={onSelectCategory ? () => onSelectCategory(entry.categoryItem) : undefined}
                disabled={!onSelectCategory}
                className="bg-card border-border/40 flex-row items-center rounded-full border px-2.5 py-1">
                <View
                  className="mr-1.5 h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <Text size="l2" className="text-foreground text-[11px] font-semibold">
                  {entry.categoryItem.category_name}
                </Text>
                <Text size="l2" variant="muted" className="ml-1 text-[10px] font-bold">
                  {entry.text}
                </Text>
              </AppPressable>
            ))}
          </View>
        </View>
      )}

      {/* Category rows */}
      {data.map((item) => (
        <CategoryRow
          key={item.category_id || item.category_name}
          item={item}
          totalOutflow={effectiveTotal}
          showYourShare={showYourShare}
          onPress={onSelectCategory}
        />
      ))}

      {/* Total row */}
      <AppPressable
        disabled={!onTotalPress}
        onPress={onTotalPress}
        haptic="selection"
        className="bg-primary/10 border-primary/20 mt-2 flex-row items-center justify-between rounded-sm border px-4 py-3">
        <Text size="p1" className="text-foreground font-extrabold">
          Total
        </Text>
        <View className="flex-row items-center gap-x-1">
          <Text size="p1" className="text-foreground font-black">
            {formatCurrency(effectiveTotal)}
          </Text>
          {onTotalPress && (
            <Ionicons name="chevron-forward" size={16} color={themeColors.primary} />
          )}
        </View>
      </AppPressable>
    </View>
  );
};

export default memo(ReportCategoryBreakdownTab);
