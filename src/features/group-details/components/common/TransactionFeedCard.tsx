import React, { memo } from 'react';
import { Platform, Pressable, StyleSheet, Text as RNText, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/core/theme/colors';
import { FONT_FAMILY } from '@/core/theme/fonts';
import { TransactionItem } from '../../types';
import { getCategoryStyles } from '../../utils/categoryStyles';
import { TransactionRowPresentation } from '../../utils/transactionRowPresentation';
import { CategoryIconGlyph } from './CategoryIcon';

interface TransactionFeedCardProps {
  item: TransactionItem;
  display: TransactionRowPresentation;
  myId: string;
  isDark?: boolean;
  subtitleOverride?: string;
  showDivider?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}

const formatStatusSentence = (text: string): string => {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const getIconAppearance = (item: TransactionItem, myId: string, isDark: boolean) => {
  if (item.transaction_type === 'EXPENSE') {
    return { bg: colors.finance.expenseSoft, color: colors.finance.expense };
  }
  if (item.transaction_type === 'INCOME') {
    return { bg: colors.finance.incomeSoft, color: colors.finance.income };
  }
  if (item.transaction_type === 'INVESTMENT') {
    return { bg: colors.finance.investmentSoft, color: colors.finance.investment };
  }
  if (item.transaction_type === 'SETTLEMENT') {
    return { bg: colors.finance.settlementSoft, color: colors.finance.settlement };
  }
  const catStyle = getCategoryStyles(item, myId, isDark);
  return {
    bg: isDark ? colors.dark.muted : colors.muted,
    color: catStyle.iconColor,
  };
};

/**
 * High-frequency FlashList row using pure StyleSheet + semantic theme tokens.
 * Avoids NativeWind/twMerge parsing, per-row ThemeContext subscriptions, and
 * redundant Android overflow clipping so fast flings stay off the JS bottleneck.
 */
const TransactionFeedCardComponent: React.FC<TransactionFeedCardProps> = ({
  item,
  display,
  myId,
  isDark = false,
  subtitleOverride,
  showDivider = true,
  onPress,
  onLongPress,
}) => {
  const catStyle = getCategoryStyles(item, myId, isDark);
  const iconAppearance = getIconAppearance(item, myId, isDark);

  const titleText = display.isSettlement
    ? item.description || item.title || 'Settlement'
    : item.title || 'Transaction';

  let actorLine = subtitleOverride;
  if (!actorLine) {
    const splitCount = !display.isSettlement ? (item.split_details?.length ?? 0) : 0;
    const actor = `${display.actionLabel} ${display.payerName}`;
    actorLine = splitCount > 1 ? `${actor} • ${splitCount} splits` : actor;
  }

  const dateTimeLine = `${display.dateLabel} • ${display.timeLabel}`;
  const isIncomeEntry = item.transaction_type === 'INCOME';
  const amountDisplay = isIncomeEntry ? `+${display.amountLabel}` : display.amountLabel;

  let statusSummary = '';
  if (display.statusText) {
    const prefix = formatStatusSentence(display.statusText);
    statusSummary = display.statusValue ? `${prefix} ${display.statusValue}` : prefix;
  }

  const foregroundColor = isDark ? colors.dark.foreground : colors.foreground;
  const mutedColor = isDark ? colors.dark.mutedForeground : colors.mutedForeground;
  const cardBg = isDark ? colors.dark.card : colors.card;
  const dividerColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.07)';
  const amountColor = isIncomeEntry ? colors.finance.income : foregroundColor;

  let statusColor: string = mutedColor;
  let statusWeight: '500' | '600' = '500';
  if (display.statusColor.includes('income')) {
    statusColor = colors.finance.income;
    statusWeight = '600';
  } else if (display.statusColor.includes('expense')) {
    statusColor = colors.finance.expense;
    statusWeight = '600';
  }

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={260}
      accessibilityRole="button"
      accessibilityLabel={`${titleText}, ${amountDisplay}`}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: cardBg },
        showDivider && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: dividerColor,
        },
        pressed && styles.pressed,
      ]}>
      <View style={[styles.iconBox, { backgroundColor: iconAppearance.bg }]}>
        <CategoryIconGlyph
          icon={catStyle.icon}
          iconType={catStyle.iconType}
          color={iconAppearance.color}
          size={18}
        />
      </View>

      <View style={styles.content}>
        <View style={styles.topLine}>
          <RNText
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            style={[styles.title, { color: foregroundColor }]}>
            {titleText}
          </RNText>
          <RNText
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            style={[styles.amount, { color: amountColor }]}>
            {amountDisplay}
          </RNText>
        </View>

        <View style={styles.midLine}>
          <RNText
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            style={[styles.actor, { color: mutedColor }]}>
            {actorLine}
          </RNText>
          {!!statusSummary && (
            <RNText
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              style={[styles.status, { color: statusColor, fontWeight: statusWeight }]}>
              {statusSummary}
            </RNText>
          )}
        </View>

        <View style={styles.dateLine}>
          <Ionicons name="checkmark-circle" size={13} color={colors.primary} style={styles.check} />
          <RNText
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            style={[styles.dateText, { color: mutedColor }]}>
            {dateTimeLine}
          </RNText>
        </View>
      </View>
    </Pressable>
  );
};

const ANDROID_TEXT_RESET = Platform.OS === 'android' ? { includeFontPadding: false } : undefined;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  pressed: {
    opacity: 0.75,
  },
  iconBox: {
    marginTop: 2,
    marginRight: 14,
    width: 40,
    height: 40,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flex: 1,
    minWidth: 0,
    fontFamily: FONT_FAMILY,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    ...ANDROID_TEXT_RESET,
  },
  amount: {
    flexShrink: 0,
    fontFamily: FONT_FAMILY,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    ...ANDROID_TEXT_RESET,
  },
  midLine: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  actor: {
    flex: 1,
    minWidth: 0,
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '400',
    ...ANDROID_TEXT_RESET,
  },
  status: {
    flexShrink: 0,
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    lineHeight: 18,
    ...ANDROID_TEXT_RESET,
  },
  dateLine: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  check: {
    marginRight: 5,
  },
  dateText: {
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    lineHeight: 16,
    fontWeight: '400',
    ...ANDROID_TEXT_RESET,
  },
});

export const TransactionFeedCard = memo(TransactionFeedCardComponent);
