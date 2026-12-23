import React, { useState } from 'react';
import { View, TouchableOpacity, Image, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/core/hooks/useTheme';
import { Text } from '@/components/ui/atoms/Text';
import { ImagePickerModal, SelectedImage } from '@/components/ui/modals/ImagePickerModal';
import { useImageViewerStore } from '@/core/store/imageViewer.store';

import { toast } from '@/components/primitives/toast';

export interface Attachment {
  uri: string;
  type?: 'image' | 'video';
  id?: string;
  attachment_id?: string;
}

interface AttachmentPickerProps {
  attachments: Attachment[];
  onAddAttachment: (attachment: Attachment) => void;
  onRemoveAttachment: (index: number) => void;
}

export const AttachmentPicker: React.FC<AttachmentPickerProps> = ({
  attachments,
  onAddAttachment,
  onRemoveAttachment,
}) => {
  const { colors: themeColors, isDark } = useTheme();
  const [isPickerModalVisible, setPickerModalVisible] = useState(false);
  const openImageViewer = useImageViewerStore((state) => state.open);

  const handleOpenPicker = () => {
    if (attachments.length >= 5) {
      toast.info('Maximum 5 receipts allowed');
      return;
    }
    setPickerModalVisible(true);
  };

  const handleSelectImages = (images: SelectedImage[]) => {
    images.forEach((img) => {
      onAddAttachment({ uri: img.uri, type: 'image' });
    });
  };

  const handlePreviewImage = (index: number) => {
    const uris = attachments.map((a) => a.uri);
    openImageViewer(uris, index);
  };

  return (
    <View className="mb-5">
      <View className="flex-row items-center justify-between mb-2.5 px-0.5">
        <Text variant="default" size="p2" className="font-semibold text-muted-foreground">
          Receipts & Notes
        </Text>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={handleOpenPicker}
          className="flex-row items-center bg-primary/10 border border-primary/20 px-3 py-1.5 rounded-full"
        >
          <Ionicons name="camera-outline" size={16} color={themeColors.primary || '#00AF66'} />
          <Text
            variant="primary"
            size="p2"
            style={{ color: themeColors.primary || '#00AF66' }}
            className="font-bold ml-1.5 text-xs"
          >
            Add Photo
          </Text>
        </TouchableOpacity>
      </View>

      {attachments.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10, paddingVertical: 4 }}
        >
          {attachments.map((attachment, index) => (
            <View key={`${attachment.uri}-${index}`} className="relative w-20 h-20">
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handlePreviewImage(index)}
                className="w-20 h-20 rounded-md overflow-hidden border border-border bg-muted"
              >
                <Image
                  source={{ uri: attachment.uri }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              </TouchableOpacity>
              {/* Circular X remove badge */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => onRemoveAttachment(index)}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                className="absolute -top-1.5 -right-1.5 bg-foreground/80 border border-background w-5 h-5 rounded-full items-center justify-center z-10"
              >
                <Ionicons name="close" size={12} color={isDark ? '#000000' : '#ffffff'} />
              </TouchableOpacity>
            </View>
          ))}
          {/* Add more button */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleOpenPicker}
            className="w-20 h-20 rounded-md border border-dashed border-border items-center justify-center bg-muted/40"
          >
            <Ionicons
              name="add"
              size={26}
              color={isDark ? themeColors.gray[400] : themeColors.gray[600]}
            />
          </TouchableOpacity>
        </ScrollView>
      ) : null}

      {/* Modern Instagram-style Image Picker Modal */}
      <ImagePickerModal
        visible={isPickerModalVisible}
        onClose={() => setPickerModalVisible(false)}
        onSelectImages={handleSelectImages}
        title="Attach Receipt"
        subtitle="Choose photo source for your bill or receipt"
        allowMultiple={true}
        selectionLimit={Math.max(1, 5 - attachments.length)}
        hideCloseButton={true}
      />
    </View>
  );
};
