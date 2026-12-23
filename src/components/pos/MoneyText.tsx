import React, { memo } from 'react';
import { Text, type TextSize, type TextVariant } from '@/components/ui/atoms/Text';
import { formatINR, type NumericInput } from '@/utils/money';

interface MoneyTextProps {
  amount: NumericInput;
  size?: TextSize;
  variant?: TextVariant;
  decimals?: number;
  className?: string;
  prefix?: string;
}

const MoneyTextComponent: React.FC<MoneyTextProps> = ({
  amount,
  size = 'p1',
  variant = 'default',
  decimals = 2,
  className,
  prefix = '',
}) => (
  <Text
    size={size}
    variant={variant}
    className={className}
    style={{ fontVariant: ['tabular-nums'] }}>
    {prefix}
    {formatINR(amount, decimals)}
  </Text>
);

export const MoneyText = memo(MoneyTextComponent);
