import { FONT_FAMILY } from '@/core/theme/fonts';
import React, { memo, useEffect, useMemo, useState } from 'react';
import { useWindowDimensions, View, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from 'react-native-gifted-charts';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';
import { AppPressable } from '@/components/ui/atoms/AppPressable';
import { EmptyState } from '@/components/feedback/EmptyState';
import { MONTH_NAMES, GroupReportMonthlySummary } from '@/features/reports/types';
import { TRANSACTION_COLORS } from '@/core/constants/ledgerConfig';
import { formatCurrency } from '@/utils/currency';

const COLOR_MAP = {
  total_expense: TRANSACTION_COLORS.EXPENSE + 'EE',
  total_income: TRANSACTION_COLORS.INCOME + 'EE',
  total_investment: TRANSACTION_COLORS.INVESTMENT + 'EE',
};

const LABEL_MAP = {
  total_expense: 'Expense',
  total_income: 'Income',
  total_investment: 'Investment',
};

interface ChartBarItem {
  value: number;
  label?: string;
  labelTextStyle?: TextStyle;
  labelWidth?: number;
  spacing?: number;
  frontColor: string;
  category: string;
  monthIndex: number;
  onPress?: () => void;
}

interface ReportChartProps {
  data: GroupReportMonthlySummary[];
  onSelectMonthStat?: (
    month: number,
    year: number,
    statType: 'ALL' | 'EXPENSE' | 'INCOME' | 'INVESTMENT',
    amount?: number
  ) => void;
}

const STAT_KEY_TYPE_MAP: Record<string, 'EXPENSE' | 'INCOME' | 'INVESTMENT'> = {
  total_expense: 'EXPENSE',
  total_income: 'INCOME',
  total_investment: 'INVESTMENT',
};

const ReportChart = ({ data, onSelectMonthStat }: ReportChartProps) => {
  const { width } = useWindowDimensions();
  const { isDark, colors } = useTheme();
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number | null>(null);

  useEffect(() => {
    setSelectedMonthIdx(null);
  }, [data]);

  // 1. Order newest-first (Current/Latest month on Left -> Older months to the Right)
  // and trim trailing zero-activity older months so empty history doesn't stretch the chart.
  const sortedData = useMemo(() => {
    if (!data || data.length === 0) return [];

    const copy = [...data].sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.month - a.month;
    });

    // Find the oldest month with non-zero financial activity (last active index in newest-first order)
    let lastActiveIdx = -1;
    for (let i = copy.length - 1; i >= 0; i--) {
      const item = copy[i];
      if (
        (item.total_expense ?? 0) > 0 ||
        (item.total_income ?? 0) > 0 ||
        (item.total_investment ?? 0) > 0
      ) {
        lastActiveIdx = i;
        break;
      }
    }

    // If no activity in any month, show at most the latest 6 months (starting from current month)
    if (lastActiveIdx === -1) {
      return copy.slice(0, 6);
    }

    // Slice from current/newest month (index 0) down to oldest active month (ensure at least 3 months)
    const activeCount = Math.max(lastActiveIdx + 1, Math.min(copy.length, 3));
    return copy.slice(0, activeCount);
  }, [data]);

  // Check if data spans across multiple calendar years to display year suffix
  const hasMultipleYears = useMemo(() => {
    if (!sortedData || sortedData.length <= 1) return false;
    const firstYear = sortedData[0].year;
    return sortedData.some((item) => item.year && item.year !== firstYear);
  }, [sortedData]);

  // Find which categories are active (> 0 in any displayed month)
  const activeCategories = useMemo(() => {
    if (!sortedData || sortedData.length === 0) return [];

    const categories: { key: keyof GroupReportMonthlySummary; label: string; color: string }[] = [];

    const hasIncome = sortedData.some((item) => (item.total_income ?? 0) > 0);
    const hasExpense = sortedData.some((item) => (item.total_expense ?? 0) > 0);
    const hasInvestment = sortedData.some((item) => (item.total_investment ?? 0) > 0);

    if (hasIncome)
      categories.push({
        key: 'total_income',
        label: LABEL_MAP.total_income,
        color: COLOR_MAP.total_income,
      });
    if (hasExpense)
      categories.push({
        key: 'total_expense',
        label: LABEL_MAP.total_expense,
        color: COLOR_MAP.total_expense,
      });
    if (hasInvestment)
      categories.push({
        key: 'total_investment',
        label: LABEL_MAP.total_investment,
        color: COLOR_MAP.total_investment,
      });

    return categories;
  }, [sortedData]);

  const numMonths = sortedData.length;
  const numCats = activeCategories.length;

  // Adaptive bar sizing & spacing depending on number of months & categories
  const barWidth = useMemo(() => {
    if (numMonths <= 2) {
      if (numCats <= 2) return 22;
      return 16;
    }
    if (numMonths <= 4) {
      if (numCats <= 2) return 18;
      if (numCats === 3) return 14;
      return 11;
    }
    if (numMonths <= 7) {
      if (numCats <= 2) return 14;
      if (numCats === 3) return 11;
      return 9;
    }
    // > 7 months
    if (numCats <= 2) return 11;
    return 8;
  }, [numMonths, numCats]);

  const interBarSpacing = 3;

  const spacingBetweenGroups = useMemo(() => {
    const baseSpacing =
      numMonths <= 2 ? 36 : numMonths <= 4 ? 26 : numMonths <= 6 ? 18 : 14;
    if (numCats === 1 && hasMultipleYears) {
      return Math.max(baseSpacing, 32);
    }
    return baseSpacing;
  }, [numMonths, numCats, hasMultipleYears]);

  const initialSpacing = useMemo(() => {
    if (numMonths <= 3) return 22;
    return 12;
  }, [numMonths]);

  const groupWidth = numCats * barWidth + (numCats - 1) * interBarSpacing;
  const totalContentWidth =
    initialSpacing + numMonths * groupWidth + (numMonths - 1) * spacingBetweenGroups + 20;
  const chartVisibleWidth = Math.max(1, width - 64);
  const isFitWithinScreen = totalContentWidth <= chartVisibleWidth;

  const chartData = useMemo(() => {
    if (!sortedData || sortedData.length === 0 || activeCategories.length === 0) return [];

    const bars: ChartBarItem[] = [];

    sortedData.forEach((item, index) => {
      const monthName = MONTH_NAMES[item.month - 1] || '';
      const monthLabel =
        hasMultipleYears && item.year ? `${monthName} '${String(item.year).slice(-2)}` : monthName;

      const isLastMonth = index === sortedData.length - 1;

      activeCategories.forEach((cat, catIdx) => {
        const isFirstCat = catIdx === 0;
        const isLastCat = catIdx === activeCategories.length - 1;

        bars.push({
          value: (item[cat.key] as number) || 0,
          label: isFirstCat ? monthLabel : undefined,
          labelTextStyle: {
            fontFamily: FONT_FAMILY,
            color: isDark ? colors.white : colors.foreground,
            fontSize: 10,
            fontWeight: '700',
            textAlign: 'center',
          },
          labelWidth: Math.max(hasMultipleYears ? 46 : 38, groupWidth + 6),
          spacing: isLastCat ? (isLastMonth ? 0 : spacingBetweenGroups) : interBarSpacing,
          frontColor: cat.color,
          category: cat.label,
          monthIndex: index,
          onPress: () => setSelectedMonthIdx(index),
        });
      });
    });

    return bars;
  }, [
    sortedData,
    activeCategories,
    hasMultipleYears,
    isDark,
    colors,
    groupWidth,
    spacingBetweenGroups,
    interBarSpacing,
  ]);

  const maxValue = useMemo(() => {
    if (chartData.length === 0) return 1000;
    const maxVal = Math.max(...chartData.map((d) => d.value));
    return maxVal > 0 ? Math.ceil(maxVal * 1.25) : 1000;
  }, [chartData]);

  // Compact Y-axis label formatter (e.g. 1.4L, 50k) to prevent number overflow
  const formatYLabel = (val: string) => {
    const num = Number(val);
    if (isNaN(num)) return val;
    if (num >= 10000000) return `${(num / 10000000).toFixed(1)}Cr`;
    if (num >= 100000) return `${(num / 100000).toFixed(1)}L`;
    if (num >= 1000) return `${(num / 1000).toFixed(0)}k`;
    return `${num}`;
  };

  if (activeCategories.length === 0 || chartData.length === 0) {
    return (
      <EmptyState
        title="No Trend Data"
        description="No transactions recorded for this period to display monthly trend chart."
        icon="bar-chart-outline"
        className="my-2"
      />
    );
  }

  const selectedMonth =
    selectedMonthIdx !== null && sortedData[selectedMonthIdx] ? sortedData[selectedMonthIdx] : null;

  return (
    <View className="bg-muted/40 border-border/30 w-full rounded-sm border px-2 pt-4 pb-2">
      {/* Legend showing only active categories */}
      <View className="mb-3 flex-row flex-wrap items-center justify-between gap-2 px-3">
        <View className="flex-row flex-wrap items-center gap-x-4 gap-y-2">
          {activeCategories.map((cat) => (
            <View key={cat.key} className="flex-row items-center">
              <View
                className="mr-1.5 h-3 w-3 rounded-full"
                style={{ backgroundColor: cat.color }}
              />
              <Text size="l2" variant="muted" className="text-xs font-semibold">
                {cat.label}
              </Text>
            </View>
          ))}
        </View>
        <Text size="l2" variant="muted" className="text-[10px] font-medium">
          Tap bar for details
        </Text>
      </View>

      {/* Selected month interactive breakdown card */}
      {selectedMonth && (
        <View className="bg-card border-border/50 mx-2 mb-3 rounded-sm border px-3 py-2.5">
          <View className="mb-2 flex-row items-center justify-between">
            <Text size="l1" className="text-foreground font-extrabold">
              {MONTH_NAMES[selectedMonth.month - 1] || ''} {selectedMonth.year}
            </Text>
            <View className="flex-row items-center gap-x-2">
              {onSelectMonthStat && (
                <AppPressable
                  onPress={() => {
                    onSelectMonthStat(selectedMonth.month, selectedMonth.year, 'ALL');
                  }}
                  haptic="selection"
                  className="bg-primary-soft flex-row items-center rounded-full px-2.5 py-1">
                  <Text size="l2" className="text-primary text-[11px] font-bold">
                    View All
                  </Text>
                  <Ionicons name="chevron-forward" size={12} color={colors.primary} />
                </AppPressable>
              )}
              <AppPressable
                onPress={() => setSelectedMonthIdx(null)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                className="rounded-full p-0.5">
                <Ionicons
                  name="close"
                  size={14}
                  color={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
                />
              </AppPressable>
            </View>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {activeCategories.map((cat) => {
              const statType = STAT_KEY_TYPE_MAP[String(cat.key)] || 'EXPENSE';
              const statValue = (selectedMonth[cat.key] as number) || 0;
              return (
                <AppPressable
                  key={cat.key}
                  disabled={!onSelectMonthStat}
                  onPress={() =>
                    onSelectMonthStat?.(
                      selectedMonth.month,
                      selectedMonth.year,
                      statType,
                      statValue
                    )
                  }
                  haptic="selection"
                  className="bg-muted/60 border-border/40 flex-row items-center rounded-full border px-2.5 py-1">
                  <View
                    className="mr-1.5 h-2 w-2 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <Text size="l2" variant="muted" className="text-[11px] font-medium">
                    {cat.label}:{' '}
                  </Text>
                  <Text size="l2" className="text-foreground text-[11px] font-extrabold">
                    {formatCurrency(statValue)}
                  </Text>
                  {onSelectMonthStat && (
                    <Ionicons
                      name="chevron-forward"
                      size={11}
                      color={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
                      style={{ marginLeft: 3 }}
                    />
                  )}
                </AppPressable>
              );
            })}
          </View>
        </View>
      )}

      <BarChart
        data={chartData}
        barWidth={barWidth}
        initialSpacing={initialSpacing}
        endSpacing={isFitWithinScreen ? 0 : 16}
        disableScroll={isFitWithinScreen}
        roundedTop
        roundedBottom
        xAxisThickness={1}
        xAxisColor={isDark ? colors.dark.border : colors.border}
        yAxisThickness={0}
        yAxisLabelWidth={36}
        formatYLabel={formatYLabel}
        yAxisTextStyle={{
          fontFamily: FONT_FAMILY,
          color: isDark ? colors.dark.mutedForeground : colors.mutedForeground,
          fontSize: 9,
          fontWeight: '600',
        }}
        noOfSections={4}
        maxValue={maxValue}
        isAnimated={numMonths <= 12}
        animationDuration={600}
        showVerticalLines={false}
        rulesType="dashed"
        rulesColor={isDark ? colors.dark.border : colors.gray[200]}
        dashGap={4}
        dashWidth={4}
        focusBarOnPress
        focusedBarConfig={{ color: isDark ? colors.gray[700] : colors.gray[300] }}
        renderTooltip={(item: ChartBarItem) => (
          <View className="bg-popover border-border/80 mb-2 items-center justify-center rounded-sm border px-3 py-1.5 shadow-md">
            <Text
              className="mb-0.5 text-[8px] font-extrabold uppercase"
              style={{ color: item.frontColor.slice(0, 7) }}>
              {item.category}
            </Text>
            <Text size="l2" className="text-foreground font-black">
              {formatCurrency(item.value)}
            </Text>
          </View>
        )}
        leftShiftForTooltip={15}
        xAxisLabelsHeight={24}
        xAxisLabelsVerticalShift={2}
        width={chartVisibleWidth}
      />
    </View>
  );
};

export default memo(ReportChart);
