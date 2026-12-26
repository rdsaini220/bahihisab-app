import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Text } from '@/components/ui/atoms/Text';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useTheme } from '@/core/hooks/useTheme';
import { LEGAL_CONSTANTS, openLegalLink } from '@/features/profile/constants';
import { cn } from '@/utils/cn';

interface TermsConsentCheckboxProps {
  value: boolean;
  error?: string;
  onToggle: () => void;
}

/**
 * Clean open-canvas DPDP statutory consent & age confirmation checkbox.
 * No outer card box; high-contrast unchecked square + balanced 2-line copy.
 */
export const TermsConsentCheckbox: React.FC<TermsConsentCheckboxProps> = ({
  value,
  error,
  onToggle,
}) => {
  const { colors } = useTheme();

  return (
    <View className="mt-4 px-0.5">
      <Pressable
        onPress={onToggle}
        hitSlop={8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: value }}
        className="flex-row items-start active:opacity-75">
        <View
          style={{ borderWidth: value ? 0 : 1.5, borderRadius: 6 }}
          className={cn(
            'mr-3 mt-0.5 h-5 w-5 shrink-0 items-center justify-center',
            value
              ? 'bg-primary'
              : error
                ? 'border-error bg-error/5'
                : 'border-muted-foreground/60 bg-background'
          )}>
          {value ? <Ionicons name="checkmark" size={14} color="#FFFFFF" /> : null}
        </View>

        <View className="flex-1">
          <Text size="c1" className="leading-5 text-muted-foreground">
            I am <Text size="c1" className="font-bold text-foreground">18+</Text> and agree to{' '}
            {BRAND_CONFIG.name}&apos;s{' '}
            <Text
              size="c1"
              variant="primary"
              className="font-semibold underline"
              onPress={() => void openLegalLink(LEGAL_CONSTANTS.TERMS_URL, 'Terms & Conditions')}>
              Terms &amp; Conditions
            </Text>{' '}
            and{' '}
            <Text
              size="c1"
              variant="primary"
              className="font-semibold underline"
              onPress={() => void openLegalLink(LEGAL_CONSTANTS.PRIVACY_POLICY_URL, 'Privacy Policy')}>
              Privacy Policy
            </Text>
            .
          </Text>
        </View>
      </Pressable>

      {error ? (
        <View className="ml-8 mt-1.5 flex-row items-center gap-1">
          <Ionicons name="alert-circle-outline" size={13} color={colors.error} />
          <Text size="c1" className="font-semibold text-error">
            {error}
          </Text>
        </View>
      ) : null}
    </View>
  );
};
