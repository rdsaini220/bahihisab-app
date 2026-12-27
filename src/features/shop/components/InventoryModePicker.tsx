import React, { memo } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import type { InventoryMode } from '@/core/hooks/useInventoryMode';
import { cn } from '@/utils/cn';

interface ModeOption {
  key: InventoryMode;
  titleKey: string;
  badgeKey?: string;
  descKey: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const MODE_OPTIONS: readonly ModeOption[] = [
  {
    key: 'billing_only',
    titleKey: 'inventoryMode.billingOnlyTitle',
    descKey: 'inventoryMode.billingOnlyDesc',
    icon: 'receipt-outline',
  },
  {
    key: 'flexible',
    titleKey: 'inventoryMode.flexibleTitle',
    badgeKey: 'inventoryMode.recommended',
    descKey: 'inventoryMode.flexibleDesc',
    icon: 'swap-vertical-outline',
  },
  {
    key: 'strict',
    titleKey: 'inventoryMode.strictTitle',
    descKey: 'inventoryMode.strictDesc',
    icon: 'shield-checkmark-outline',
  },
];

interface InventoryModePickerProps {
  value: InventoryMode;
  onChange: (mode: InventoryMode) => void;
  disabled?: boolean;
  /** Optional live count of negative-stock items to warn softly when choosing `strict`. */
  negativeCount?: number;
}

export const InventoryModePicker: React.FC<InventoryModePickerProps> = memo(
  ({ value, onChange, disabled = false, negativeCount = 0 }) => {
    const { colors } = useTheme();
    const { t } = useTranslation();

    return (
      <View className="gap-2.5">
        {MODE_OPTIONS.map((opt) => {
          const active = value === opt.key;
          return (
            <Pressable
              key={opt.key}
              disabled={disabled}
              onPress={() => onChange(opt.key)}
              className={cn(
                'flex-row items-start gap-3 rounded-2xl border p-3.5 active:opacity-80',
                active ? 'border-primary bg-emerald-soft' : 'border-border bg-card',
                disabled && 'opacity-60'
              )}>
              <View
                className={cn(
                  'mt-0.5 h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                  active ? 'bg-primary' : 'bg-muted'
                )}>
                <Ionicons
                  name={opt.icon}
                  size={18}
                  color={active ? colors.white : colors.mutedForeground}
                />
              </View>
              <View className="min-w-0 flex-1">
                <View className="flex-row flex-wrap items-center gap-2">
                  <Text
                    size="p2"
                    className={cn('font-bold', active ? 'text-primary' : 'text-foreground')}>
                    {t(opt.titleKey)}
                  </Text>
                  {opt.badgeKey ? (
                    <View className="rounded-full bg-card px-2 py-0.5">
                      <Text size="c1" className="text-[10px] font-bold text-primary">
                        {t(opt.badgeKey)}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text size="c1" variant="muted" className="mt-0.5 leading-4">
                  {t(opt.descKey)}
                </Text>
              </View>
              <Ionicons
                name={active ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={active ? colors.primary : colors.mutedForeground}
                style={{ marginTop: 2 }}
              />
            </Pressable>
          );
        })}

        {value === 'strict' && negativeCount > 0 ? (
          <View className="flex-row items-center gap-2 rounded-xl border border-warning/40 bg-warning-soft px-3 py-2">
            <Ionicons name="alert-circle-outline" size={16} color={colors.warningDark} />
            <Text size="c1" className="flex-1 font-medium text-warning-dark dark:text-warning">
              {t('inventoryMode.negativeWarning', { count: negativeCount })}
            </Text>
          </View>
        ) : null}
      </View>
    );
  }
);

InventoryModePicker.displayName = 'InventoryModePicker';
