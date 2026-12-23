import React, { useCallback, useMemo, useEffect, useRef } from 'react';
import { View, Keyboard, BackHandler } from 'react-native';
import { BottomSheetModal, BottomSheetView } from '@gorhom/bottom-sheet';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '../../ui/atoms/Text';
import { cn } from '@/utils/cn';
import { BottomSheetBlurBackdrop } from './BottomSheetBlurBackdrop';

interface AppBottomSheetProps {
  sheetRef: React.RefObject<BottomSheetModal | null>;
  snapPoints?: string[] | number[];
  title?: string;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  onChange?: (index: number) => void;
  disableBottomSheetView?: boolean;
}

export const AppBottomSheet: React.FC<AppBottomSheetProps> = ({
  sheetRef,
  snapPoints,
  title,
  children,
  className = '',
  contentClassName = '',
  onChange,
  disableBottomSheetView = false,
}) => {
  const { isDark, colors } = useTheme();

  const resolvedSnapPoints = useMemo(() => snapPoints || ['50%'], [snapPoints]);

  const renderBackdrop = useCallback(
    (props: import('@gorhom/bottom-sheet').BottomSheetBackdropProps) => <BottomSheetBlurBackdrop {...props} />,
    []
  );

  const isOpenRef = useRef(false);

  const handleSheetChanges = useCallback(
    (index: number) => {
      if (index >= 0) {
        if (!isOpenRef.current) {
          Keyboard.dismiss();
        }
        isOpenRef.current = true;
      } else {
        isOpenRef.current = false;
      }
      onChange?.(index);
    },
    [onChange]
  );

  useEffect(() => {
    const onBackPress = () => {
      if (isOpenRef.current) {
        if (typeof sheetRef !== 'function' && sheetRef?.current) {
          sheetRef.current.dismiss();
        }
        return true;
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress
    );

    return () => backHandler.remove();
  }, [sheetRef]);

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={resolvedSnapPoints}
      backdropComponent={renderBackdrop}
      enablePanDownToClose
      enableDynamicSizing={!disableBottomSheetView ? true : false}
      onChange={handleSheetChanges}
      backgroundStyle={{
        backgroundColor: isDark ? colors.dark[3] : colors.white,
        borderRadius: 24,
      }}
      handleIndicatorStyle={{
        backgroundColor: isDark ? colors.dark[5] : colors.gray[200],
        width: 48,
        height: 5,
        borderRadius: 2.5,
      }}
    >
      {disableBottomSheetView ? (
        <View className={cn('flex-1 px-5 pb-8', className)}>
          {title && (
            <View className="items-center pb-3 border-b border-border/40">
              <Text size="s2" className="font-bold text-center text-foreground pb-1">
                {title}
              </Text>
            </View>
          )}
          <View className={cn('flex-1', contentClassName)}>
            {children}
          </View>
        </View>
      ) : (
        <BottomSheetView className={cn('flex-1 px-5 pb-8', className)}>
          {title && (
            <View className="items-center pb-3 border-b border-border/40">
              <Text size="s2" className="font-bold text-center text-foreground pb-1">
                {title}
              </Text>
            </View>
          )}
          <View className={cn('flex-1', contentClassName)}>
            {children}
          </View>
        </BottomSheetView>
      )}
    </BottomSheetModal>
  );
};
