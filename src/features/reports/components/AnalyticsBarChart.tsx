import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { Ionicons } from '@expo/vector-icons';
import { MoneyText } from '@/components/pos/MoneyText';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { formatCompactINR } from '@/core/utils/dateRange';
import type { TimelineChartPoint } from '../api/useTimelineAnalytics';
import { cn } from '@/utils/cn';

export type ChartMetricMode = 'compare' | 'sales' | 'purchase' | 'profit';

interface AnalyticsBarChartProps {
  series: TimelineChartPoint[];
  mode: ChartMetricMode;
  onModeChange: (m: ChartMetricMode) => void;
  selectedKey: string | null;
  onSelectPoint: (point: TimelineChartPoint) => void;
  onOpenBills?: (point: TimelineChartPoint) => void;
  canViewProfit: boolean;
}

export const AnalyticsBarChart: React.FC<AnalyticsBarChartProps> = ({
  series,
  mode,
  onModeChange,
  selectedKey,
  onSelectPoint,
  onOpenBills,
  canViewProfit,
}) => {
  const { colors, isDark } = useTheme();
  const mutedFg = isDark ? colors.dark.mutedForeground : colors.mutedForeground;

  const modes: Array<{ key: ChartMetricMode; label: string }> = [
    { key: 'compare', label: 'Compare' },
    { key: 'sales', label: 'Sales' },
    { key: 'purchase', label: 'Purchase' },
    ...(canViewProfit ? [{ key: 'profit' as const, label: 'Profit' }] : []),
  ];

  const selectedPoint = useMemo(() => {
    if (!series.length) return null;
    if (selectedKey) return series.find((p) => p.key === selectedKey) ?? series[series.length - 1];
    return series[series.length - 1];
  }, [selectedKey, series]);

  const barData = useMemo(() => {
    if (!series.length) return [];
    const items: Array<Record<string, unknown>> = [];
    for (const pt of series) {
      const isSelected = selectedPoint?.key === pt.key;
      const saleVal = Math.max(0, Number(pt.net_sales) || 0);
      const purVal = Math.max(0, Number(pt.purchase_total) || 0);
      const profVal = Math.max(0, Number(pt.net_profit ?? 0) || 0);

      if (mode === 'compare') {
        items.push({
          value: saleVal,
          label: pt.label,
          spacing: 3,
          labelWidth: 38,
          frontColor: isSelected ? colors.highlight : colors.primary,
          onPress: () => onSelectPoint(pt),
        });
        items.push({
          value: purVal,
          spacing: 14,
          frontColor: isSelected ? '#F59E0B' : '#D97706',
          onPress: () => onSelectPoint(pt),
        });
      } else {
        const val = mode === 'sales' ? saleVal : mode === 'purchase' ? purVal : profVal;
        const baseColor =
          mode === 'purchase' ? '#D97706' : mode === 'profit' ? '#0EA5E9' : colors.primary;
        items.push({
          value: val,
          label: pt.label,
          frontColor: isSelected ? colors.highlight : baseColor,
          onPress: () => onSelectPoint(pt),
        });
      }
    }
    return items;
  }, [colors.highlight, colors.primary, mode, onSelectPoint, selectedPoint?.key, series]);

  return (
    <View className="rounded-2xl border border-border bg-card p-4">
      {/* Metric Toggle */}
      <View className="mb-3 flex-row gap-1.5">
        {modes.map((m) => {
          const active = mode === m.key;
          return (
            <Pressable
              key={m.key}
              onPress={() => onModeChange(m.key)}
              className={cn(
                'flex-1 items-center rounded-xl border py-1.5 active:opacity-80',
                active ? 'border-secondary bg-secondary' : 'border-border bg-background'
              )}>
              <Text
                size="c1"
                className={cn('font-bold', active ? 'text-white' : 'text-foreground')}>
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Pinned Selected Point Detail Banner */}
      {selectedPoint && (
        <View className="mb-3 flex-row items-center justify-between rounded-xl border border-primary/25 bg-emerald-soft px-3 py-2.5">
          <View className="flex-1 pr-2">
            <Text size="c1" className="font-bold text-secondary dark:text-primary">
              {selectedPoint.date_from === selectedPoint.date_to
                ? selectedPoint.date_from
                : `${selectedPoint.label} (${selectedPoint.date_from.slice(5)} → ${selectedPoint.date_to.slice(5)})`}
            </Text>
            <View className="mt-1 flex-row flex-wrap items-center gap-x-3 gap-y-0.5">
              <Text size="c1" className="text-foreground">
                Sale:{' '}
                <MoneyText
                  amount={selectedPoint.net_sales}
                  size="c1"
                  className="font-bold text-primary"
                />
              </Text>
              <Text size="c1" className="text-foreground">
                Pur:{' '}
                <MoneyText
                  amount={selectedPoint.purchase_total}
                  size="c1"
                  className="font-bold text-warning-dark"
                />
              </Text>
              {canViewProfit && selectedPoint.net_profit != null && (
                <Text size="c1" className="text-foreground">
                  Profit:{' '}
                  <MoneyText
                    amount={selectedPoint.net_profit}
                    size="c1"
                    className={cn(
                      'font-bold',
                      Number(selectedPoint.net_profit) < 0 ? 'text-error' : 'text-secondary dark:text-primary'
                    )}
                  />
                </Text>
              )}
            </View>
          </View>
          {onOpenBills && (
            <Pressable
              onPress={() => onOpenBills(selectedPoint)}
              className="flex-row items-center gap-1 rounded-full bg-secondary px-2.5 py-1.5 active:opacity-80">
              <Text size="c1" className="font-bold text-white">
                Bills
              </Text>
              <Ionicons name="arrow-forward" size={12} color="#FFFFFF" />
            </Pressable>
          )}
        </View>
      )}

      {/* Legend */}
      {mode === 'compare' && (
        <View className="mb-2 flex-row items-center gap-4">
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors.primary }} />
            <Text size="c1" variant="muted">
              Sales
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: '#D97706' }} />
            <Text size="c1" variant="muted">
              Purchase
            </Text>
          </View>
          <Text size="c1" variant="muted" className="ml-auto">
            Tap any bar for details
          </Text>
        </View>
      )}

      {barData.length === 0 ? (
        <View className="h-36 items-center justify-center">
          <Text size="c1" variant="muted">
            No transactions in this range.
          </Text>
        </View>
      ) : (
        <BarChart
          data={barData as never}
          barWidth={mode === 'compare' ? 14 : 24}
          spacing={mode === 'compare' ? 14 : 16}
          roundedTop
          noOfSections={4}
          hideRules
          yAxisThickness={0}
          yAxisLabelWidth={46}
          formatYLabel={(lbl) => formatCompactINR(lbl)}
          xAxisThickness={1}
          xAxisColor={isDark ? colors.dark.border : colors.border}
          xAxisLabelTextStyle={{ color: mutedFg, fontSize: 10 }}
          yAxisTextStyle={{ color: mutedFg, fontSize: 10 }}
          height={155}
          scrollToEnd={series.length > 6}
          isAnimated={false}
        />
      )}
    </View>
  );
};
