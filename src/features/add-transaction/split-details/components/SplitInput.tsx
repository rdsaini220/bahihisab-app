import React, { useState, useEffect } from 'react';
import { View, TextInput } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';

interface SplitInputProps {
  value: number;
  isPercentage: boolean;
  isReadonly?: boolean;
  onChange?: (val: number) => void;
  isDark: boolean;
}

export const SplitInput: React.FC<SplitInputProps> = ({ value, isPercentage, isReadonly, onChange, isDark }) => {
  const formattedValue = Number(value.toFixed(2));
  const [text, setText] = useState(String(formattedValue));

  useEffect(() => {
    const parsed = parseFloat(text) || 0;
    if (parsed !== formattedValue && !text.endsWith('.') && text !== '') {
      setText(String(formattedValue));
    }
  }, [formattedValue, text]);

  return (
    <View className="flex-row items-center justify-end bg-background rounded-sm px-2 border border-border">
      {!isPercentage && <Text variant="muted" size="p2" className={`mr-1 ${isReadonly ? 'text-muted-foreground' : 'text-primary'}`}>₹</Text>}
      <TextInput className="font-sans"
        keyboardType="decimal-pad"
        value={isReadonly ? String(formattedValue) : text}
        editable={!isReadonly}
        onChangeText={(val) => {
          setText(val);
          if (onChange) onChange(parseFloat(val) || 0);
        }}
        style={{
          textAlign: 'right',
          fontWeight: '800',
          color: isDark ? (isReadonly ? '#888888' : '#FFFFFF') : (isReadonly ? '#888888' : '#000000'),
          fontSize: 16,
          paddingVertical: 6,
          paddingHorizontal: 4,
          minWidth: 48,
        }}
      />
      {isPercentage && <Text variant="muted" size="p2" className={`ml-1 ${isReadonly ? 'text-muted-foreground' : 'text-primary'}`}>%</Text>}
    </View>
  );
};
