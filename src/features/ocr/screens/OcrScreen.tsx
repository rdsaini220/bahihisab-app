import React, { useState, useEffect, useRef, useCallback } from 'react';
import { routes } from '@/core/navigation/routes';
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Image,
  InteractionManager,
  BackHandler,
} from 'react-native';
import { Text } from '@/components/ui/atoms/Text';
import { CameraView, Camera, FlashMode } from 'expo-camera';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams, useNavigation } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { processImageForOCR } from '../services/ocrService';
import { useOcrStore } from '../store/useOcrStore';
import { useTheme } from '@/core/hooks/useTheme';
import { cn } from '@/utils/cn';
import { logger } from '@/core/lib/logger';
import { Button } from '@/components/ui/atoms/Button';

export const OcrScreen = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { sharedImageUri } = useLocalSearchParams<{ sharedImageUri?: string }>();

  const handleBack = useCallback(() => {
    if (sharedImageUri) {
      router.replace(routes.tabs.home);
      return;
    }
    const navState = navigation.getState();
    if (navigation.canGoBack() && navState && navState.index > 0) {
      try {
        navigation.goBack();
      } catch {
        router.replace(routes.tabs.home);
      }
    } else {
      router.replace(routes.tabs.home);
    }
  }, [sharedImageUri, navigation, router]);

  useEffect(() => {
    const onHardwareBack = () => {
      handleBack();
      return true;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', onHardwareBack);
    return () => subscription.remove();
  }, [handleBack]);

  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingImageUri, setProcessingImageUri] = useState<string | null>(null);
  const [scanFailed, setScanFailed] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [flashMode, setFlashMode] = useState<FlashMode>('off');
  const cameraRef = useRef<CameraView>(null);

  const setScannedData = useOcrStore((state) => state.setScannedData);

  const laserY = useSharedValue(0);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isProcessing) {
      setScanStep(0);
      interval = setInterval(() => {
        setScanStep((prev) => (prev + 1) % 3);
      }, 700);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isProcessing]);

  const SCAN_STEPS = [
    '🔍 Scanning Receipt...',
    '⚡ Extracting Amount & Date...',
    '✨ Matching Context...',
  ];

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    })();

    // Start Laser Animation
    laserY.value = withRepeat(
      withTiming(320, { duration: 2200, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  useEffect(() => {
    // If entered via Share Intent with an image
    if (sharedImageUri && !isProcessing) {
      // Delay the OCR processing until navigation slide animation is complete
      // and prevent UI thread blocking.
      InteractionManager.runAfterInteractions(() => {
        let uri = decodeURIComponent(sharedImageUri);
        // Ensure absolute paths from share intent have the file:// prefix
        if (uri.startsWith('/') && !uri.startsWith('file://')) {
          uri = `file://${uri}`;
        }
        handleProcessImage(uri);
      });
    }
  }, [sharedImageUri]);

  const animatedLaserStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: laserY.value }],
    };
  });

  const handleProcessImage = async (uri: string) => {
    setProcessingImageUri(uri);
    setIsProcessing(true);
    setScanFailed(false);
    try {
      const parsedData = await processImageForOCR(uri);
      const existingData = useOcrStore.getState().scannedData;

      // Smart merge: if parsedData missed something but existingData (e.g. from shared caption or SMS) has it, keep it!
      const mergedAmount = parsedData?.amount || existingData?.amount || null;
      const mergedMerchant = parsedData?.merchantName || existingData?.merchantName || null;
      const mergedDate = parsedData?.date || existingData?.date || null;
      const mergedUpiRef = parsedData?.upiRef || existingData?.upiRef || null;
      const mergedAppSource =
        parsedData?.appSource && parsedData.appSource !== 'Unknown'
          ? parsedData.appSource
          : existingData?.appSource || null;
      const mergedType =
        parsedData?.type && parsedData.type !== 'UNKNOWN'
          ? parsedData.type
          : existingData?.type || 'UNKNOWN';
      const mergedNotes =
        [existingData?.notes, parsedData?.notes].filter(Boolean).join(' | ') || null;

      const hasAmount = Boolean(
        mergedAmount && parseFloat(mergedAmount.replace(/[^0-9.]/g, '')) > 0
      );
      const finalUri = parsedData?.imageUri || uri;
      setProcessingImageUri(finalUri);

      setScannedData({
        amount: mergedAmount,
        merchantName: mergedMerchant,
        date: mergedDate,
        upiRef: mergedUpiRef,
        appSource: mergedAppSource,
        imageUri: finalUri,
        type: mergedType,
        notes: mergedNotes,
      });

      if (hasAmount) {
        router.replace(routes.transaction.add({ source: 'OCR_PARSER' }));
      } else {
        setScanFailed(true);
      }
    } catch (error) {
      logger.error('OCR error:', error);
      const existingData = useOcrStore.getState().scannedData;
      setScannedData({
        amount: existingData?.amount || null,
        merchantName: existingData?.merchantName || null,
        date: existingData?.date || null,
        upiRef: existingData?.upiRef || null,
        appSource: existingData?.appSource || null,
        imageUri: uri,
        type: existingData?.type || 'UNKNOWN',
        notes: existingData?.notes || null,
      });
      setScanFailed(true);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTakePicture = async () => {
    if (cameraRef.current) {
      setIsProcessing(true);
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.85,
          skipProcessing: true, // Prevents RAM OOM on budget Android devices
        });
        if (photo?.uri) {
          await handleProcessImage(photo.uri);
        } else {
          // Camera returned no URI — show scanFailed
          logger.error('Camera returned no URI.');
          setScanFailed(true);
          setIsProcessing(false);
        }
      } catch (err) {
        logger.error('Failed to take picture', err);
        setScanFailed(true);
        setIsProcessing(false);
      }
    }
  };

  const handlePickImage = async () => {
    try {
      // Pick image with full quality 1.0 (uncompressed if <= 2MB)
      const response = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        quality: 1,
      });

      if (!response.canceled && response.assets[0].uri) {
        await handleProcessImage(response.assets[0].uri);
      }
    } catch (error) {
      logger.error('Image picker error:', error);
      // Show scanFailed modal so user can retry or add manually
      setScanFailed(true);
      setIsProcessing(false);
    }
  };

  const handleAddManually = useCallback(() => {
    router.replace(routes.transaction.add({ source: 'OCR_PARSER' }));
  }, [router]);

  const handleTryAgain = useCallback(() => {
    setScanFailed(false);
    setProcessingImageUri(null);
    handlePickImage();
  }, [handlePickImage]);

  const toggleFlash = () => {
    setFlashMode((prev) => (prev === 'off' ? 'on' : 'off'));
  };

  if (hasPermission === null) {
    return <View className="flex-1 bg-black" />;
  }
  if (hasPermission === false) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <View className="mb-4 h-16 w-16 items-center justify-center rounded-full border border-red-500/30 bg-red-500/15">
          <Ionicons name="camera-reverse-outline" size={32} color="#f75555" />
        </View>
        <Text size="h4" className="text-foreground mb-2 text-center font-bold">
          Camera Access Required
        </Text>
        <Text size="p2" variant="muted" className="mb-6 text-center">
          Please allow camera permission in settings to scan bills and receipts.
        </Text>
        <Button label="Go Back" variant="primary" onPress={handleBack} className="px-8" />
      </View>
    );
  }

  return (
    <View className="relative flex-1 bg-black">
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFillObject}
        facing="back"
        flash={flashMode}
      />

      {/* Dark Overlay with Cutout Illusion */}
      <View className="absolute inset-0 z-10 bg-black/40" />

      {/* Header */}
      <View
        className="relative z-20 flex-row items-center justify-between px-5 pb-2"
        style={{ paddingTop: insets.top + 1 }}>
        <TouchableOpacity onPress={handleBack} className="rounded-full bg-black/30 p-2">
          <Ionicons name="chevron-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text className="text-xl font-bold tracking-wide text-white">Scan Receipt</Text>
        <TouchableOpacity className="rounded-full bg-black/30 p-2">
          <Ionicons name="help-outline" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Viewfinder Frame (Google Translate / Lens Style Scanner) */}
      <View className="relative z-20 flex-1 items-center justify-center px-6">
        <View className="relative aspect-[3/4] w-full max-w-[320px] overflow-hidden rounded-2xl border border-white/10 bg-black/20 shadow-2xl">
          {/* Image Preview during parsing */}
          {processingImageUri ? (
            <Image
              source={{ uri: processingImageUri }}
              className="absolute inset-0 z-10 h-full w-full"
              resizeMode="cover"
            />
          ) : null}

          {/* Soft tint overlay when scanning image */}
          {processingImageUri && <View className="absolute inset-0 z-20 bg-black/20" />}

          {/* Corners */}
          <View className="border-primary absolute top-0 left-0 z-30 h-12 w-12 rounded-tl-xl border-t-4 border-l-4 shadow-lg" />
          <View className="border-primary absolute top-0 right-0 z-30 h-12 w-12 rounded-tr-xl border-t-4 border-r-4 shadow-lg" />
          <View className="border-primary absolute bottom-0 left-0 z-30 h-12 w-12 rounded-bl-xl border-b-4 border-l-4 shadow-lg" />
          <View className="border-primary absolute right-0 bottom-0 z-30 h-12 w-12 rounded-br-xl border-r-4 border-b-4 shadow-lg" />

          {/* Glowing Laser Scanning Beam */}
          <Animated.View
            className="bg-primary absolute top-0 right-2 left-2 z-40 h-1 rounded-full"
            style={[
              animatedLaserStyle,
              {
                shadowColor: '#00AB6B',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.95,
                shadowRadius: 12,
                elevation: 8,
              },
            ]}
          />

          {/* Status Badge (Google Translate style live animated steps) */}
          <View className="absolute right-4 bottom-4 left-4 z-40 items-center">
            {isProcessing ? (
              <View className="border-primary/50 flex-row items-center rounded-full border bg-black/90 px-4 py-2 shadow-2xl">
                <ActivityIndicator size="small" color="#76fbb3" className="mr-2.5" />
                <Text className="text-xs font-bold tracking-wider text-white">
                  {SCAN_STEPS[scanStep]}
                </Text>
              </View>
            ) : (
              <Text className="rounded-full bg-black/50 px-4 py-1.5 text-center text-xs font-medium text-white opacity-80">
                Align receipt within the frame to scan
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Controls */}
      <View className="relative z-20 flex-row items-center justify-between bg-black/50 px-10 pt-6 pb-12">
        <TouchableOpacity
          onPress={handlePickImage}
          disabled={isProcessing}
          activeOpacity={0.7}
          className="flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-white/10 active:opacity-60">
          <MaterialIcons name="photo-library" size={24} color="#ffffff" />
        </TouchableOpacity>

        {/* Shutter Button */}
        <TouchableOpacity
          onPress={handleTakePicture}
          disabled={isProcessing}
          activeOpacity={0.8}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-white p-1.5 active:opacity-80">
          <View className="bg-primary flex h-full w-full items-center justify-center rounded-full">
            <Ionicons name="camera" size={32} color="#ffffff" />
          </View>
        </TouchableOpacity>

        {/* Flash Toggle */}
        <TouchableOpacity
          onPress={toggleFlash}
          disabled={isProcessing}
          activeOpacity={0.7}
          className={`flex h-14 w-14 items-center justify-center rounded-full border border-white/20 active:opacity-60 ${flashMode === 'on' ? 'bg-white/30' : 'bg-white/10'}`}>
          <MaterialIcons
            name={flashMode === 'on' ? 'flash-off' : 'flash-on'}
            size={24}
            color={flashMode === 'on' ? '#76fbb3' : '#ffffff'}
          />
        </TouchableOpacity>
      </View>

      {/* Data Not Found Floating Modal Dialog */}
      {scanFailed && (
        <View className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 px-6">
          <View className="bg-card border-border w-full max-w-[340px] items-center rounded-3xl border p-6 shadow-2xl">
            <View className="mb-4 h-16 w-16 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/15">
              <Ionicons name="document-text-outline" size={32} color="#f59e0b" />
            </View>

            <Text size="h4" className="text-foreground mb-2 text-center font-bold">
              Data Not Found
            </Text>
            <Text size="p2" variant="muted" className="mb-6 px-2 text-center leading-5">
              Could not extract receipt details. Please upload a clearer image or add details
              manually.
            </Text>

            <View className="w-full flex-col gap-3">
              <Button
                label="Try Again"
                variant="secondary"
                onPress={handleTryAgain}
                className="w-full"
              />
              <Button
                label="Add Manually"
                variant="primary"
                onPress={handleAddManually}
                className="w-full"
              />
            </View>
          </View>
        </View>
      )}
    </View>
  );
};
