import React, { useEffect, useRef, useState } from 'react';
import {
  NativeSyntheticEvent,
  TextInput,
  TextInputKeyPressEventData,
  View,
} from 'react-native';
import { cn } from '@/utils/cn';

interface OTPInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  error?: boolean;
  autoFocus?: boolean;
  onComplete?: (otp: string) => void;
}

export const OTPInput: React.FC<OTPInputProps> = ({
  length = 4,
  value,
  onChange,
  className = '',
  error = false,
  autoFocus = false,
  onComplete,
}) => {
  const inputs = useRef<Array<TextInput | null>>([]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(autoFocus ? 0 : null);

  const safeLength = length === 6 ? 6 : 4;
  const digits = value.replace(/\D/g, '').slice(0, safeLength);
  const otpArray = Array.from({ length: safeLength }, (_, i) => digits[i] ?? '');

  useEffect(() => {
    if (autoFocus) {
      const timer = setTimeout(() => inputs.current[0]?.focus(), 120);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [autoFocus, safeLength]);

  const handleChange = (text: string, index: number) => {
    const clean = text.replace(/\D/g, '');

    // Smart paste / SMS autofill support (handles full 4 or 6 digit OTP)
    if (clean.length > 1) {
      const pasted = clean.slice(0, safeLength);
      onChange(pasted);
      const targetIdx = Math.min(pasted.length, safeLength - 1);
      inputs.current[targetIdx]?.focus();
      if (pasted.length === safeLength) {
        onComplete?.(pasted);
      }
      return;
    }

    const next = [...otpArray];
    next[index] = clean.slice(-1);
    const joined = next.join('');
    onChange(joined);

    if (clean.length > 0 && index < safeLength - 1) {
      inputs.current[index + 1]?.focus();
    }
    if (joined.replace(/\D/g, '').length === safeLength) {
      onComplete?.(joined);
    }
  };

  const handleKeyPress = (
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number
  ) => {
    if (e.nativeEvent.key === 'Backspace' && !otpArray[index] && index > 0) {
      const next = [...otpArray];
      next[index - 1] = '';
      onChange(next.join(''));
      inputs.current[index - 1]?.focus();
    }
  };

  return (
    <View
      className={cn(
        'w-full flex-row items-center justify-between',
        safeLength === 6 ? 'gap-2' : 'gap-3',
        className
      )}>
      {otpArray.map((digit, index) => {
        const isFocused = focusedIndex === index;
        const isFilled = Boolean(digit);
        return (
          <View
            key={index}
            className={cn(
              'flex-1 items-center justify-center rounded-2xl border-2 bg-muted',
              safeLength === 6 ? 'h-14' : 'h-16',
              error
                ? 'border-error bg-error-soft'
                : isFocused
                  ? 'border-primary bg-emerald-soft'
                  : isFilled
                    ? 'border-secondary/40 bg-card'
                    : 'border-border'
            )}>
            <TextInput
              ref={(ref) => {
                inputs.current[index] = ref;
              }}
              className="h-full w-full font-sans text-2xl font-bold text-foreground"
              style={{ textAlign: 'center', fontVariant: ['tabular-nums'] }}
              keyboardType="number-pad"
              maxLength={safeLength}
              textContentType={index === 0 ? 'oneTimeCode' : 'none'}
              autoComplete={index === 0 ? 'sms-otp' : 'off'}
              value={digit}
              onChangeText={(text) => handleChange(text, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              onFocus={() => setFocusedIndex(index)}
              onBlur={() => setFocusedIndex((prev) => (prev === index ? null : prev))}
              accessibilityLabel={`OTP digit ${index + 1} of ${safeLength}`}
            />
          </View>
        );
      })}
    </View>
  );
};
