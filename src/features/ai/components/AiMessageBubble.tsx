import React, { memo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { AIChatMessage } from '../types';
import {
  BarChartWidget,
  DataTableWidget,
  SummaryCardWidget,
  TransactionFlowWidget,
  GroupCardWidget,
  TransactionCardWidget,
} from './AiWidgets';

interface AiMessageBubbleProps {
  message: AIChatMessage;
  onSuggestionPress: (suggestion: string) => void;
}

const formatMessageTime = (dateString?: string): string => {
  if (!dateString) {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export const AiMessageBubble = memo(({ message, onSuggestionPress }: AiMessageBubbleProps) => {
  const { colors } = useTheme();
  const isUser = message.role === 'user';

  const textContent =
    typeof message.text === 'string' && message.text
      ? message.text
      : typeof message.message_text === 'string'
      ? message.message_text
      : '';

  const messageData = message.data || message.response_json || null;
  const hasWidget = !isUser && !!messageData;
  const timeFormatted = formatMessageTime(message.createdAt);

  const isSuccessConfirmation =
    !isUser &&
    (textContent.toLowerCase().includes('create ho gaya') ||
      textContent.toLowerCase().includes('add ho gaya') ||
      textContent.toLowerCase().includes('ban gaya') ||
      textContent.toLowerCase().includes('success') ||
      textContent.toLowerCase().includes('created successfully'));

  // ── 1. Text / Markdown ─────────────────────────────────────────────────
  const renderTextContent = () => {
    if (!textContent) return null;

    if (isUser) {
      return (
        <View className="w-full">
          <Text variant="default" size="p2" className="font-semibold shrink">
            {textContent}
          </Text>
          <View className="flex-row items-center justify-end gap-1 mt-1.5">
            <Text variant="muted" size="l2" className="mr-1">
              {timeFormatted}
            </Text>
            <Ionicons name="checkmark-done" size={13} color={colors.primary} />
          </View>
        </View>
      );
    }

    const lines = textContent.split('\n');

    // If a widget is present, show introductory lines only
    let displayLines = lines;
    if (hasWidget) {
      // If widget is SUMMARY_CARD, the widget is already a complete, visual, self-contained card
      // with its own header, numbers, tip, and action buttons. Do not show duplicate raw text card!
      if (
        message.ui_type === 'SUMMARY_CARD' ||
        messageData?.income !== undefined ||
        messageData?.expense !== undefined ||
        messageData?.total_group_spend !== undefined ||
        messageData?.overall_net_balance !== undefined
      ) {
        return null;
      }

      const firstListIdx = lines.findIndex((l: string) => /^\s*(\d+[\.\)]|\*|-|\*\*)\s+/.test(l));
      if (firstListIdx !== -1) {
        displayLines = lines.slice(0, firstListIdx).filter((l: string) => l.trim().length > 0);
      }
    }

    // Loan does not exist in BahiPen; filter out any legacy loan lines from text display
    displayLines = displayLines.filter((l: string) => {
      const lower = l.toLowerCase();
      if (lower.includes('loan') || lower.includes('ऋण') || lower.includes('karz')) {
        return false;
      }
      return true;
    });

    if (displayLines.length === 0) return null;

    return (
      <View className="gap-1.5">
        {/* If confirmation text, show green checkmark header */}
        {isSuccessConfirmation && (
          <View className="flex-row items-center gap-1.5 mb-1">
            <View className="w-5 h-5 rounded-md bg-primary items-center justify-center mr-1">
              <Ionicons name="checkmark" size={12} color={colors.white} />
            </View>
          </View>
        )}

        {displayLines.map((line: string, lineIdx: number) => {
          const trimmed = line.trim();
          if (!trimmed) return null;

          // Check if this line is an actual bullet list item (must have a space or tab after marker, and NOT be bold '**')
          const isExplicitBullet =
            !trimmed.startsWith('**') &&
            (trimmed.startsWith('* ') ||
              trimmed.startsWith('- ') ||
              trimmed.startsWith('+ ') ||
              trimmed.startsWith('• '));

          const numberedMatch = !isExplicitBullet ? trimmed.match(/^(\d+)[\.\)]\s+(.*)/) : null;
          const isNumbered = !isExplicitBullet && !!numberedMatch;
          const isBullet = isExplicitBullet;

          let cleanLine = trimmed;
          let bulletSymbol = '•';

          if (isBullet) {
            cleanLine = trimmed.substring(2).trim();
          } else if (isNumbered && numberedMatch) {
            bulletSymbol = `${numberedMatch[1]}.`;
            cleanLine = numberedMatch[2].trim();
          }

          // Strip markdown headers like ### or ##
          if (cleanLine.startsWith('#')) {
            cleanLine = cleanLine.replace(/^#+\s*/, '');
          }

          // Strip leading/trailing single asterisks (e.g. *Title* or *📊 Title)
          if (cleanLine.startsWith('*') && !cleanLine.startsWith('**')) {
            cleanLine = cleanLine.substring(1).trim();
          }
          if (cleanLine.endsWith('*') && !cleanLine.endsWith('**')) {
            cleanLine = cleanLine.substring(0, cleanLine.length - 1).trim();
          }

          // Check for bold wrapping e.g. **Heading**
          const isHeader = !isBullet && !isNumbered && cleanLine.startsWith('**') && cleanLine.endsWith('**') && cleanLine.length > 4;
          if (isHeader) {
            cleanLine = cleanLine.substring(2, cleanLine.length - 2).trim();
          }

          const parts = cleanLine.split('**');
          const renderedParts = parts.map((part: string, partIdx: number) => {
            const isBold = isHeader || partIdx % 2 === 1;
            return (
              <Text
                key={partIdx}
                className={isBold ? 'font-black text-foreground' : 'font-medium text-foreground/90'}
              >
                {part}
              </Text>
            );
          });

          const isListItem = isBullet || isNumbered;

          return (
            <View key={lineIdx} className={isListItem ? 'flex-row items-start pl-1 my-0.5' : 'my-0.5'}>
              {isListItem && (
                <View className="min-w-[16px] mr-1 items-start mt-0.5">
                  <Text variant="primary" size="l1" className="font-black">{bulletSymbol}</Text>
                </View>
              )}
              <Text variant="default" size="p2" className={`leading-relaxed shrink ${isListItem ? 'flex-1' : 'w-full'}`}>
                {renderedParts}
              </Text>
            </View>
          );
        })}

        {/* Timestamp for assistant */}
        <Text variant="muted" size="l2" className="self-end mt-1">
          {timeFormatted}
        </Text>
      </View>
    );
  };

  // ── 2. Widget ──────────────────────────────────────────────────────────
  const renderWidget = () => {
    if (!hasWidget) return null;

    // Detect group creation (creation action returns group info without spend summary stats)
    if (
      (messageData?.group_id || (messageData?.name && (messageData?.members || messageData?.group_type))) &&
      message.ui_type !== 'SUMMARY_CARD' &&
      messageData?.total_group_spend === undefined &&
      messageData?.overall_net_balance === undefined
    ) {
      return <GroupCardWidget data={messageData as any} />;
    }

    // Detect transaction added
    if (
      messageData?.transaction_id &&
      !messageData?.columns &&
      !messageData?.income &&
      !messageData?.labels
    ) {
      return <TransactionCardWidget data={messageData as any} />;
    }

    switch (message.ui_type) {
      case 'TABLE':
        return <DataTableWidget data={messageData as never} />;
      case 'SUMMARY_CARD':
        return <SummaryCardWidget data={messageData as never} onActionPress={onSuggestionPress} />;
      case 'BAR_CHART':
        return <BarChartWidget data={messageData as never} />;
      case 'transaction_flow':
        return <TransactionFlowWidget data={messageData as never} />;
      default:
        if (messageData?.income !== undefined || messageData?.expense !== undefined) {
          return <SummaryCardWidget data={messageData as never} onActionPress={onSuggestionPress} />;
        }
        return null;
    }
  };

  const textNode = renderTextContent();

  return (
    <View className="w-full mb-3">
      {isUser ? (
        // ── Full-Width User Chat Card (Max Radius XL, Reduced Bottom-Right Radius, No Shadow) ────
        <View
          className="w-full p-3.5 rounded-xl bg-income-soft border border-income/30 overflow-hidden"
          style={{ borderBottomRightRadius: 4 }}
        >
          {textNode}
        </View>
      ) : (
        // ── Full-Width AI Response Card (No Left Icon, Max Radius XL, Reduced Bottom-Left Radius, No Shadow) ──
        <View className="w-full gap-2">
          {textNode ? (
            <View
              className="w-full p-3.5 rounded-xl bg-card border border-border/70 overflow-hidden"
              style={{ borderBottomLeftRadius: 4 }}
            >
              {textNode}
            </View>
          ) : null}

          {renderWidget()}
        </View>
      )}
    </View>
  );
});

export default AiMessageBubble;
