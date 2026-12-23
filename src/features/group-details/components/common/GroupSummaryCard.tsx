import React, { memo, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Pressable, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { formatNumber } from '@/utils/formatNumber';
import { cn } from '@/utils/cn';
import {
  TRANSACTION_ICONS,
  TRANSACTION_COLORS,
  TRANSACTION_BG_CLASSES,
} from '@/core/constants/ledgerConfig';
import { CategoryIcon } from '@/features/category/components/CategoryIcon';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';

interface GroupSummaryCardProps {
  title: string;
  amount: number;
  amountColor?: string;
  secondaryTitle?: string;
  secondaryAmount?: number;
  secondaryColor?: string;
  primaryFlow?: 'INCOME' | 'INVESTMENT' | 'EXPENSE' | 'MIXED' | 'SETTLEMENT';
  breakdown?: {
    income: number;
    expense: number;
    investment: number;
  };
  totalMembers?: number;
  myNetBalance?: number;
  currency?: string;
  groupType: string;
  avatarUrl?: string | null;
  onSendPress?: () => void;
  onReceivePress?: () => void;
  onSettingPress?: () => void;
  onSettlePress?: () => void;
  onRemindPress?: () => void;
  onAddTransactionPress?: () => void;
  groupId?: string;
  groupName?: string;
  onAnalyticsPress?: () => void;
}

export const GroupSummaryCard = memo(
  ({
    title,
    amount,
    amountColor = 'text-foreground',
    secondaryTitle,
    secondaryAmount,
    secondaryColor = 'text-income',
    primaryFlow,
    breakdown,
    totalMembers = 0,
    currency = '₹',
    groupType,
    avatarUrl,
    onSendPress,
    onReceivePress,
    onSettingPress,
    onSettlePress,
    onRemindPress,
    onAddTransactionPress,
    groupId,
    groupName,
    onAnalyticsPress,
  }: GroupSummaryCardProps) => {
    const { colors, isDark } = useTheme();
    const foregroundColor = isDark ? colors.white : colors.gray[900];
    const [imgError, setImgError] = useState(false);

    // Map incoming old-style colors to new design tokens
    let displayAmountColor = 'text-foreground';
    if (
      amountColor.includes('red') ||
      amountColor.includes('rose') ||
      amountColor.includes('owe') ||
      amountColor.includes('pay') ||
      amountColor.includes('expense')
    ) {
      displayAmountColor = 'text-expense';
    } else if (
      amountColor.includes('emerald') ||
      amountColor.includes('green') ||
      amountColor.includes('get') ||
      amountColor.includes('income')
    ) {
      displayAmountColor = 'text-income';
    } else if (
      amountColor.includes('investment') ||
      amountColor.includes('blue')
    ) {
      displayAmountColor = 'text-investment';
    }

    let displaySecondaryColor = 'text-income';
    if (secondaryColor) {
      if (secondaryColor.includes('expense') || secondaryColor.includes('red')) {
        displaySecondaryColor = 'text-expense';
      } else if (secondaryColor.includes('investment') || secondaryColor.includes('blue')) {
        displaySecondaryColor = 'text-investment';
      } else if (
        secondaryColor.includes('income') ||
        secondaryColor.includes('emerald') ||
        secondaryColor.includes('green')
      ) {
        displaySecondaryColor = 'text-income';
      } else {
        displaySecondaryColor = secondaryColor;
      }
    }

    const getGroupTypeStyles = (type: string) => {
      const uppercaseType = type.toUpperCase();
      if (uppercaseType in TRANSACTION_ICONS) {
        return {
          bg: TRANSACTION_BG_CLASSES[uppercaseType as keyof typeof TRANSACTION_BG_CLASSES],
          color: TRANSACTION_COLORS[uppercaseType as keyof typeof TRANSACTION_COLORS],
          icon: TRANSACTION_ICONS[uppercaseType as keyof typeof TRANSACTION_ICONS],
        };
      }
      if (uppercaseType === 'FRIEND') {
        return {
          bg: 'bg-settlement-soft',
          color: colors.finance.settlement,
          icon: 'person-outline' as const,
        };
      }
      if (uppercaseType === 'SHARED') {
        return {
          bg: 'bg-primary/10',
          color: colors.primary,
          icon: 'people-outline' as const,
        };
      }
      return { bg: 'bg-muted', color: colors.mutedForeground, icon: 'wallet-outline' as const };
    };

    const typeStyles = getGroupTypeStyles(groupType);

    const router = useRouter();

    // Determine Add button label & icon based on group type and primary cash flow
    const getAddButtonConfig = (_type: string, flow?: string) => {
      if (flow === 'INCOME') {
        return {
          label: 'Add Income',
          icon: <Ionicons name="add" size={16} color={colors.finance.income} />,
          txType: 'INCOME' as const,
        };
      }
      if (flow === 'INVESTMENT') {
        return {
          label: 'Add Investment',
          icon: <Ionicons name="add" size={16} color={colors.finance.investment} />,
          txType: 'INVESTMENT' as const,
        };
      }
      return {
        label: 'Add Expense',
        icon: <Ionicons name="add" size={16} color={colors.primary} />,
        txType: 'EXPENSE' as const,
      };
    };

    const addConfig = getAddButtonConfig(groupType, primaryFlow);

    const handleAddPress = () => {
      if (onAddTransactionPress) {
        onAddTransactionPress();
      } else {
        router.push(
          routes.transaction.add({
            groupId,
            groupType: 'SHARED',
            transactionType: addConfig.txType,
          })
        );
      }
    };

    const handleAnalyticsPress = () => {
      if (onAnalyticsPress) {
        onAnalyticsPress();
      } else if (groupId) {
        router.push(routes.group.report(groupId, { groupName: groupName || title || '' }));
      } else {
        router.push(routes.tabs.reports);
      }
    };

    // Dynamic Hero Gradient & Ambient Glow derived 100% from theme tokens (No hardcoded hex)
    const cardBg = isDark ? colors.dark.card : colors.card;
    const isFriend = groupType.toUpperCase() === 'FRIEND';
    const accentColor = isFriend
      ? colors.finance.settlement
      : primaryFlow === 'INCOME'
        ? colors.finance.income
        : primaryFlow === 'INVESTMENT'
          ? colors.finance.investment
          : primaryFlow === 'EXPENSE'
            ? colors.finance.expense
            : typeStyles.color;
    // Ambient radial glow orb derived dynamically from theme accent color
    const glowColor = `${accentColor}${isDark ? '24' : '33'}`;
    // Elegant 3-stop hero diagonal gradient flowing from cardBg to subtle accent tints
    const gradientColors = [
      cardBg,
      `${accentColor}${isDark ? '0D' : '08'}`,
      `${accentColor}${isDark ? '1A' : '12'}`,
    ];

    return (
      <View className="border-border/40 bg-card relative mx-3 overflow-hidden rounded-xl border">
        <LinearGradient
          colors={gradientColors as [string, string, ...string[]]}
          locations={[0, 0.5, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.95, y: 0.45 }}
          style={styles.container}>
          {/* Top circle ambient radial glow with type-specific color */}
          <View pointerEvents="none" style={[styles.glowOrbContainer, { left: '14%', top: -85 }]}>
            <LinearGradient
              colors={[glowColor, 'transparent']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          </View>

          {/* Ambient SVG Leaf artwork (Center & Right) mirroring Home SummaryCard */}
          <View
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants">
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 360 232"
              preserveAspectRatio="xMidYMid slice">
              <Defs>
                <SvgGradient id="groupSummaryLeaf" x1="0" y1="0" x2="1" y2="1">
                  <Stop
                    offset="0"
                    stopColor={accentColor || colors.success}
                    stopOpacity={isDark ? 0.18 : 0.28}
                  />
                  <Stop
                    offset="1"
                    stopColor={colors.primary}
                    stopOpacity="0.02"
                  />
                </SvgGradient>
              </Defs>
              <Path
                d="M150 232 C230 194 332 174 360 140 L360 232 Z"
                fill={accentColor || colors.success}
                opacity={0.07}
              />
              <Path
                d="M120 162 C128 90 179 52 228 54 C212 112 180 148 120 162 Z"
                fill="url(#groupSummaryLeaf)"
              />
              <Path
                d="M120 162 Q160 108 207 73"
                stroke={cardBg}
                strokeWidth="1"
                opacity={0.35}
                fill="none"
              />
              <Path
                d="M326 240 C310 200 323 185 351 171 C355 204 344 225 326 240 Z"
                fill="url(#groupSummaryLeaf)"
              />
              <Path
                d="M312 244 C286 228 288 208 292 195 C316 210 325 228 312 244 Z"
                fill={accentColor || colors.primary}
                opacity={0.25}
              />
              <Path
                d="M334 232 C334 199 347 186 354 180"
                stroke={cardBg}
                strokeWidth="1"
                opacity={0.5}
                fill="none"
              />
            </Svg>
          </View>
          {/* Header section with group type, Wallet icon, and Top-Right Mini Bar Chart */}
          <View className="mb-4 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View
                style={{ backgroundColor: `${accentColor}1A` }}
                className="border-border/60 h-10 w-10 items-center justify-center overflow-hidden rounded-full border">
                {avatarUrl && !imgError ? (
                  <Image
                    source={{ uri: avatarUrl }}
                    className="h-full w-full"
                    resizeMode="cover"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <Ionicons
                    name={typeStyles.icon as React.ComponentProps<typeof Ionicons>['name']}
                    size={18}
                    color={accentColor}
                  />
                )}
              </View>
              <View>
                <Text size="p2" className="text-foreground mt-0.5 font-black uppercase">
                  {isFriend ? 'FRIEND' : 'GROUP'} OVERVIEW
                </Text>
              </View>
            </View>

            {/* Top-Right Mini Bar Chart (Click to open Group Analytics) */}
            <Pressable
              onPress={handleAnalyticsPress}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="View group analytics"
              className="shrink-0 flex-row items-center gap-x-1.5 overflow-hidden opacity-70">
              <View className="h-6 shrink-0 flex-row items-end gap-x-1">
                {[8, 14, 18, 24].map((height, index) => (
                  <View
                    key={height}
                    style={{
                      height,
                      width: 4,
                      flexShrink: 0,
                      opacity: 0.3 + index * 0.2,
                      backgroundColor: accentColor || colors.success,
                    }}
                    className="rounded-full"
                  />
                ))}
              </View>
            </Pressable>
          </View>

          {/* Balance Display: Left (Total Spending) & Right (Your Share for Multi-member Groups) */}
          <View className="mb-4 flex-row items-end justify-between">
            {/* Left Metric: Total Spending / Total Income (for Income group) */}
            <View className="mr-3 flex-1">
              <Text size="l2" variant="muted" className="font-bold tracking-wider uppercase">
                {title}
              </Text>
              <View className="mt-1 flex-row items-center">
                <Text className={`text-2xl font-black ${displayAmountColor} mr-2`}>
                  {formatNumber(amount, { currency, decimals: 0 })}
                </Text>
              </View>
            </View>

            {/* Right Metric: Your Share (only for multi-member groups) */}
            {totalMembers > 1 && secondaryAmount !== undefined ? (
              <View className="items-end pl-2">
                <Text size="l2" variant="muted" className="font-bold tracking-wider uppercase text-right">
                  {secondaryTitle || 'Your Share'}
                </Text>
                <View className="mt-1 flex-row items-center justify-end">
                  <Text className="text-foreground text-2xl font-black tracking-tight">
                    {formatNumber(secondaryAmount, {
                      currency,
                      decimals: 2,
                      trim: true,
                    })}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>

          {/* Multi-metric Breakdown Strip (Shown whenever multiple transaction types exist) */}
          {breakdown &&
            ((breakdown.income > 0 ? 1 : 0) +
              (breakdown.expense > 0 ? 1 : 0) +
              (breakdown.investment > 0 ? 1 : 0)) > 1 ? (
            <View className="border-border/30 bg-card/60 mb-5 flex-row items-center justify-around rounded-sm border py-2.5 px-3">
              {breakdown.expense > 0 ? (
                <View className="items-center">
                  <Text size="l2" variant="muted" className="font-bold text-[10px] tracking-wider uppercase">
                    Expense
                  </Text>
                  <Text size="p2" className="text-foreground font-black mt-0.5">
                    {formatNumber(breakdown.expense, { currency, compact: true })}
                  </Text>
                </View>
              ) : null}
              {breakdown.income > 0 ? (
                <View className="items-center">
                  <Text size="l2" variant="muted" className="font-bold text-[10px] tracking-wider uppercase">
                    Income
                  </Text>
                  <Text size="p2" className="text-income font-black mt-0.5">
                    {formatNumber(breakdown.income, { currency, compact: true })}
                  </Text>
                </View>
              ) : null}
              {breakdown.investment > 0 ? (
                <View className="items-center">
                  <Text size="l2" variant="muted" className="font-bold text-[10px] tracking-wider uppercase">
                    Investment
                  </Text>
                  <Text size="p2" className="text-investment font-black mt-0.5">
                    {formatNumber(breakdown.investment, { currency, compact: true })}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Stats Grid or Send/Receive/Remind Buttons */}
          {groupType.toUpperCase() === 'FRIEND' && (onSendPress || onReceivePress) ? (
            <View className="flex-row justify-between gap-x-2">
              {onSendPress && (
                <Button
                  label="Send"
                  onPress={onSendPress}
                  variant="outline"
                  className="bg-card border-border/40 h-12 flex-1 border"
                  labelClassName="font-extrabold text-xs text-foreground"
                  icon={<Ionicons name="send" size={14} color={colors.finance.expense} />}
                />
              )}

              {onReceivePress && (
                <Button
                  label="Receive"
                  onPress={onReceivePress}
                  variant="outline"
                  className="bg-card border-border/40 h-12 flex-1 border"
                  labelClassName="font-extrabold text-xs text-foreground"
                  icon={<Ionicons name="arrow-down" size={14} color={colors.finance.income} />}
                />
              )}

              {onRemindPress && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={onRemindPress}
                  className="bg-card border-border/40 h-12 w-12 items-center justify-center rounded-2xl border">
                  <Ionicons
                    name="notifications-outline"
                    size={18}
                    color={colors.finance.settlement}
                  />
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View>
              {/* Settle Up, Add Transaction, Remind and Settings Row */}
              <View className="flex-row items-center justify-between gap-2">
                {totalMembers !== 1 && onSettlePress ? (
                  <Button
                    label="Settle Up"
                    onPress={onSettlePress}
                    variant="outline"
                    className="bg-card border-border/40 h-12 self-start border px-12"
                    labelClassName="font-extrabold text-xs text-foreground"
                    icon={
                      <CategoryIcon
                        icon="handshake"
                        iconType="MaterialCommunityIcons"
                        size={16}
                        color={foregroundColor}
                      />
                    }
                  />
                ) : (
                  <Button
                    label={addConfig.label}
                    onPress={handleAddPress}
                    variant="outline"
                    className="bg-card border-border/40 h-12 self-start border px-12"
                    labelClassName="font-extrabold text-xs text-foreground"
                    icon={addConfig.icon}
                  />
                )}
                <View className="flex-row items-center gap-2">
                  {totalMembers !== 1 && onRemindPress && (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={onRemindPress}
                      className="bg-card border-border/40 h-12 w-12 items-center justify-center rounded-2xl border">
                      <Ionicons name="notifications-outline" size={18} color={foregroundColor} />
                    </TouchableOpacity>
                  )}

                  {onSettingPress && (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={onSettingPress}
                      className="bg-card border-border/40 h-12 w-12 items-center justify-center rounded-2xl border">
                      <Ionicons name="settings-outline" size={18} color={foregroundColor} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          )}
        </LinearGradient>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  glowOrbContainer: {
    position: 'absolute',
    width: 260,
    height: 180,
    borderRadius: 130,
    overflow: 'hidden',
  },
});

GroupSummaryCard.displayName = 'GroupSummaryCard';
