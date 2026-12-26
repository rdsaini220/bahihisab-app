import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { AppModal } from '@/components/primitives/modal/AppModal';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { useAppDialog } from '@/core/alert-dialog/useAppDialogStore';
import { useTheme } from '@/core/hooks/useTheme';
import { colors } from '@/core/theme/colors';
import { cn } from '@/utils/cn';

export interface SelectedImage {
  uri: string;
  type?: 'image' | 'video';
  fileName?: string | null;
  mimeType?: string | null;
}

export interface ImagePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectImages: (images: SelectedImage[]) => void;
  title?: string;
  subtitle?: string;
  allowMultiple?: boolean;
  selectionLimit?: number;
  hideCloseButton?: boolean;
}

interface PickerOptionItemProps {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBgClass: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}

/**
 * Reusable single option item for image picking (Camera / Gallery)
 */
const PickerOptionItem: React.FC<PickerOptionItemProps> = ({
  icon,
  iconColor,
  iconBgClass,
  title,
  subtitle,
  onPress,
}) => {
  const { isDark } = useTheme();

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={onPress}
      className={`flex-row items-center p-3 rounded-md border border-border/60 ${isDark ? 'bg-muted/30 active:bg-muted/60' : 'bg-muted/40 active:bg-muted/80'
        }`}
    >
      <View
        className={cn(
          'w-12 h-12 rounded-2xl border items-center justify-center mr-3.5',
          iconBgClass
        )}
      >
        <Ionicons name={icon} size={24} color={iconColor} />
      </View>
      <View className="flex-1">
        <Text size="p2" className="font-bold text-foreground">
          {title}
        </Text>
        <Text size="l2" className="text-muted-foreground mt-0.5">
          {subtitle}
        </Text>
      </View>
      <View className="w-7 h-7 rounded-full bg-muted/70 items-center justify-center ml-2">
        <Ionicons
          name="chevron-forward"
          size={16}
          color={isDark ? colors.gray[400] : colors.gray[600]}
        />
      </View>
    </TouchableOpacity>
  );
};

export const ImagePickerModal: React.FC<ImagePickerModalProps> = ({
  visible,
  onClose,
  onSelectImages,
  title = 'Attach Receipt',
  subtitle = 'Choose photo source for your bill or receipt',
  allowMultiple = true,
  selectionLimit = 5,
  hideCloseButton = false,
}) => {
  const { colors: themeColors, isDark } = useTheme();
  const { error: showDialogError } = useAppDialog();

  const handleTakePhoto = async () => {
    // Immediately close modal on tap
    onClose();

    setTimeout(async () => {
      try {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          showDialogError({
            title: 'Camera Permission Required',
            description: 'Please grant camera access from your device settings to capture receipts and bills.',
          });
          return;
        }

        const result = await ImagePicker.launchCameraAsync({
          allowsEditing: false,
          quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
          const mapped: SelectedImage[] = result.assets.map((asset) => ({
            uri: asset.uri,
            type: 'image',
            fileName: asset.fileName,
            mimeType: asset.mimeType,
          }));
          onSelectImages(mapped);
        }
      } catch (error) {
        showDialogError({
          title: 'Camera Error',
          description: 'Could not open camera. Please try again.',
        });
      }
    }, 150);
  };

  const handlePickGallery = async () => {
    // Immediately close modal on tap
    onClose();

    setTimeout(async () => {
      try {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          showDialogError({
            title: 'Photo Library Permission Required',
            description: 'Please grant photo library access from your device settings to select pictures.',
          });
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: false,
          quality: 0.8,
          allowsMultipleSelection: allowMultiple,
          selectionLimit: allowMultiple ? selectionLimit : 1,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
          const mapped: SelectedImage[] = result.assets.map((asset) => ({
            uri: asset.uri,
            type: 'image',
            fileName: asset.fileName,
            mimeType: asset.mimeType,
          }));
          onSelectImages(mapped);
        }
      } catch (error) {
        showDialogError({
          title: 'Gallery Error',
          description: 'Could not open photo gallery. Please try again.',
        });
      }
    }, 150);
  };

  const pickerOptions: PickerOptionItemProps[] = [
    {
      id: 'camera',
      icon: 'camera',
      iconColor: themeColors.primary || '#00AF66',
      iconBgClass: 'bg-primary/10 border-primary/25',
      title: 'Take Photo',
      subtitle: 'Capture receipt or document with camera',
      onPress: handleTakePhoto,
    },
    {
      id: 'gallery',
      icon: 'images',
      iconColor: themeColors.infoDark,
      iconBgClass: 'bg-info-soft border-info/25',
      title: 'Choose from Gallery',
      subtitle: 'Select saved bills or photos from device',
      onPress: handlePickGallery,
    },
  ];

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      position="bottom"
      hideHeader
      className="p-0 rounded-2xl overflow-hidden bg-card shadow-2xl"
    >
      <View className="px-5 pt-3 pb-5">
        {/* Drag Handle Bar */}
        <View className="items-center pb-3">
          <View className="w-10 h-1 rounded-full bg-border" />
        </View>

        {/* Modal Header */}
        <View className="flex-row items-center justify-between pb-3.5 mb-3 border-b border-border/40">
          <View className="flex-1 pr-2">
            <Text size="s1" className="font-bold text-foreground">
              {title}
            </Text>
            {!!subtitle && (
              <Text size="p2" className="text-muted-foreground text-xs mt-0.5">
                {subtitle}
              </Text>
            )}
          </View>
          {!hideCloseButton && (
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              className="w-8 h-8 rounded-full bg-muted/80 items-center justify-center"
            >
              <Ionicons name="close" size={18} color={isDark ? colors.gray[300] : colors.gray[700]} />
            </TouchableOpacity>
          )}
        </View>

        {/* Action Options (DRY mapped from props) */}
        <View className="gap-y-2.5 mb-4">
          {pickerOptions.map((option) => (
            <PickerOptionItem key={option.id} {...option} />
          ))}
        </View>

        {/* Bottom Cancel Button */}
        <Button
          variant="secondary"
          label="Cancel"
          onPress={onClose}
          className="w-full bg-muted/70 py-3"
          labelClassName="font-semibold text-foreground"
        />
      </View>
    </AppModal>
  );
};
