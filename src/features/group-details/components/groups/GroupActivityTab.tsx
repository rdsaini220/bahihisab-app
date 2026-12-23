import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import {
  SettingsListRow,
  SettingsSectionHeader,
  type SettingsListRowProps,
} from '../common/SettingsListRow';

interface GroupActivityTabProps {
  groupId: string;
  groupName?: string;
  displayTitle?: string;
  isSingleMember?: boolean;
  onOpenReminders?: () => void;
  onOpenImport?: () => void;
  onOpenExport?: () => void;
}

interface SettingsSection {
  title: string;
  items: SettingsListRowProps[];
}

/**
 * Full-bleed Manage tab matching the Transaction Feed visual hierarchy:
 * grouped `bg-muted/75` section headers, flat `bg-card` rows, and `rounded-sm` icon boxes.
 */
export const GroupActivityTab = ({
  groupId,
  groupName,
  displayTitle,
  isSingleMember = false,
  onOpenReminders,
  onOpenImport,
  onOpenExport,
}: GroupActivityTabProps) => {
  const router = useRouter();

  const sections = useMemo<SettingsSection[]>(
    () => [
      {
        title: 'Insights & Activity',
        items: [
          {
            label: 'Group Insights',
            subLabel: 'Monthly spending & category breakdown',
            icon: 'bar-chart-outline',
            tone: 'income',
            onPress: () =>
              router.push(
                routes.group.report(groupId, { groupName: displayTitle || groupName || '' })
              ),
          },
          ...(!isSingleMember && onOpenReminders
            ? [
                {
                  label: 'Reminders',
                  subLabel: 'Manage debt reminders for the group',
                  icon: 'notifications-outline' as const,
                  tone: 'investment' as const,
                  onPress: onOpenReminders,
                },
              ]
            : []),
          {
            label: 'Activity Log',
            subLabel: 'Group history, member changes & edits',
            icon: 'pulse-outline',
            tone: 'primary',
            onPress: () =>
              router.push(
                routes.group.activityLog(groupId, {
                  groupName: groupName || '',
                  displayTitle: displayTitle || groupName || '',
                })
              ),
          },
        ],
      },
      {
        title: 'Data & Tools',
        items: [
          {
            label: 'Import Transactions',
            subLabel: 'Import expenses from CSV or Excel',
            icon: 'cloud-upload-outline',
            tone: 'loan',
            onPress: onOpenImport,
          },
          {
            label: 'Export Report',
            subLabel: 'Download as CSV or Excel',
            icon: 'download-outline',
            tone: 'settlement',
            disabled: !onOpenExport,
            onPress: onOpenExport,
          },
        ],
      },
      {
        title: 'Preferences',
        items: [
          {
            label: 'Group Settings',
            subLabel: 'Edit name, members & preferences',
            icon: 'settings-outline',
            tone: 'neutral',
            onPress: () => router.push(routes.group.edit(groupId)),
          },
        ],
      },
    ],
    [
      displayTitle,
      groupId,
      groupName,
      isSingleMember,
      onOpenExport,
      onOpenImport,
      onOpenReminders,
      router,
    ]
  );

  return (
    <View className="bg-card flex-1">
      {sections.map((section) => (
        <View key={section.title}>
          <SettingsSectionHeader title={section.title} />
          {section.items.map((item, idx) => (
            <SettingsListRow
              key={item.label}
              {...item}
              showDivider={idx < section.items.length - 1}
            />
          ))}
        </View>
      ))}
    </View>
  );
};
