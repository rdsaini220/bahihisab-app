import React from 'react';
import { View, Image } from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { AppModal } from '@/components/primitives/modal/AppModal';

interface AppUpdateModalProps {
  visible: boolean;
  isForceUpdate?: boolean;
  updateLabel?: string;
  onUpdate: () => void;
  onLater: () => void;
}

export const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  visible,
  isForceUpdate = false,
  updateLabel = "Update Now",
  onUpdate,
  onLater,
}) => {
  return (
    <AppModal
      visible={visible}
      onClose={onLater}
      dismissible={!isForceUpdate}
      hideHeader
      position="bottom"
    >
      <View className="flex-row w-full mb-4">
        {/* Left Icon */}
        <View className="mr-4">
          <View className="h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-border bg-white p-1.5">
            <Image
              source={require('@/assets/logo/logo.png')}
              style={{ width: 42, height: 42 }}
              resizeMode="contain"
            />
          </View>
        </View>

        {/* Texts */}
        <View className="flex-1 justify-center">
          <Text size="s1" className="font-bold text-foreground mb-1">
            BahiHisab is now faster & better!
          </Text>
          <Text size="p2" className="text-muted-foreground leading-5 mt-1">
            We&apos;ve polished things under the hood to bring you an even smoother experience. Takes just a moment.
          </Text>
        </View>
      </View>

      {/* Buttons Row */}
      <View className="flex-row items-center justify-between w-full mt-4">
        {!isForceUpdate && (
          <View className="flex-1 mr-2">
            <Button
              label="Later"
              onPress={onLater}
              variant="ghost"
              className="bg-muted w-full"
              labelClassName="text-foreground"
            />
          </View>
        )}

        <View className="flex-1">
          <Button
            label={updateLabel}
            onPress={onUpdate}
            variant="primary"
            className="w-full"
          />
        </View>
      </View>
    </AppModal>
  );
};
