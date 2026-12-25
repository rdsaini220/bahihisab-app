import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';

interface InvoiceActionButtonsProps {
  onShareWhatsApp: () => void;
  onPrint: () => void;
  onDownloadPdf: () => void;
  shareLabel?: string;
  className?: string;
}

export const InvoiceActionButtons: React.FC<InvoiceActionButtonsProps> = ({
  onShareWhatsApp,
  onPrint,
  onDownloadPdf,
  shareLabel = 'WhatsApp',
  className,
}) => {
  const { colors } = useTheme();

  const actions: Array<{
    key: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    iconColor: string;
    onPress: () => void;
  }> = [
    {
      key: 'whatsapp',
      label: shareLabel,
      icon: 'logo-whatsapp',
      iconColor: colors.primary,
      onPress: onShareWhatsApp,
    },
    {
      key: 'print',
      label: 'Print',
      icon: 'print-outline',
      iconColor: colors.foreground,
      onPress: onPrint,
    },
    {
      key: 'pdf',
      label: 'PDF',
      icon: 'document-text-outline',
      iconColor: colors.foreground,
      onPress: onDownloadPdf,
    },
  ];

  return (
    <View className={cn('flex-row gap-2.5', className)}>
      {actions.map((item) => (
        <Pressable
          key={item.key}
          onPress={item.onPress}
          className="h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-2 active:opacity-75">
          <Ionicons name={item.icon} size={16} color={item.iconColor} />
          <Text size="c1" numberOfLines={1} className="font-bold text-foreground">
            {item.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
};
