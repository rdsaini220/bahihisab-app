import React, { ComponentProps, memo, useMemo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  SegmentedTabs,
  SegmentedTabItem,
} from '@/components/ui/molecules/SegmentedTabs';
import { cn } from '@/utils/cn';

export interface ReportTabItem {
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  value?: string;
}

export const REPORT_TABS: readonly ReportTabItem[] = [
  { value: 'Overview', label: 'Overview', icon: 'bar-chart-outline' },
  { value: 'Breakdown', label: 'Breakdown', icon: 'pie-chart-outline' },
  { value: 'Settlements', label: 'Settlements', icon: 'swap-horizontal-outline' },
] as const;

export type ReportTabLabel = 'Overview' | 'Trends' | 'Breakdown' | 'Settlements' | string;

interface ReportTabBarProps {
  activeTab: ReportTabLabel;
  onTabPress: (tab: ReportTabLabel) => void;
  tabs?: readonly ReportTabItem[];
  className?: string;
}

/**
 * Shared segmented tab bar component matching GroupDetailsTabs design
 * for switching between Overview (chart), Breakdown (category lists),
 * and Settlements (friend settlement breakdown).
 */
const ReportTabBar = ({
  activeTab,
  onTabPress,
  tabs = REPORT_TABS,
  className,
}: ReportTabBarProps) => {
  const segmentedOptions = useMemo<SegmentedTabItem[]>(() => {
    return tabs.map((t) => ({
      value: t.value ?? t.label,
      label: t.label,
      icon: t.icon,
    }));
  }, [tabs]);

  return (
    <View className={cn('mb-4', className)}>
      <SegmentedTabs
        tabs={segmentedOptions}
        activeTab={activeTab}
        onChange={onTabPress}
        layout="vertical"
        shape="rounded-2xl"
        dismissKeyboard
      />
    </View>
  );
};

export default memo(ReportTabBar);
