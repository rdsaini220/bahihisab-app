import React, { useRef, useEffect } from 'react';
import { View, Modal, FlatList, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useImageViewerStore } from '@/core/store/imageViewer.store';
import { Header } from '@/components/ui/organisms/Header';

export const GlobalImageViewer: React.FC = () => {
  const { visible, images, initialIndex, close } = useImageViewerStore();
  const { width } = useWindowDimensions();
  const flatListRef = useRef<FlatList>(null);
  const currentIndex = useRef(initialIndex);

  useEffect(() => {
    currentIndex.current = initialIndex;
  }, [visible, initialIndex]);

  // Re-align the current image after resizing instead of returning to the first image.
  useEffect(() => {
    if (visible && images.length > 0) {
      const timeout = setTimeout(() => {
        const index = Math.min(Math.max(currentIndex.current, 0), images.length - 1);
        flatListRef.current?.scrollToIndex({ index, animated: false });
      }, 100);
      return () => clearTimeout(timeout);
    }
  }, [visible, initialIndex, images.length, width]);

  if (!visible || images.length === 0) return null;

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={close}>
      <View className="flex-1">
        {/* Standard App Header */}
        <Header
          title={images.length > 1 ? `Receipt 1 of ${images.length}` : 'Attached Receipt'}
          onBackPress={close}
          // rightActions={
          //   <TouchableOpacity
          //     onPress={close}
          //     className="w-9 h-9"
          //   >
          //     <Ionicons name="close" size={28} color="currentColor" className="text-foreground" />
          //   </TouchableOpacity>
          // }
          className='bg-muted/40'
        />

        <FlatList
          ref={flatListRef}
          data={images}
          className="flex-1"
          keyExtractor={(_, index) => index.toString()}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          getItemLayout={(_, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
          onMomentumScrollEnd={(e) => {
            if (width > 0) {
              currentIndex.current = Math.round(e.nativeEvent.contentOffset.x / width);
            }
          }}
          renderItem={({ item }) => (
            <View style={{ width, height: '100%', justifyContent: 'center', alignItems: 'center' }}>
              <Image
                source={item}
                style={{ width: '95%', height: '100%' }}
                contentFit="contain"
                transition={200}
              />
            </View>
          )}
        />
      </View>
    </Modal>
  );
};
