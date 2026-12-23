import React from 'react';
import { routes } from '@/core/navigation/routes';
import { useRouter } from 'expo-router';
import { ActionCard } from '@/features/home/components/ActionCard';

export const OcrScanButton = () => {
  const router = useRouter();

  const navigateToOcr = () => {
    router.push(routes.ocr());
  };

  return (
    <ActionCard
      label="Scan Receipt"
      subtitle="Camera / Gallery"
      icon="camera"
      badgeText="OCR Scan"
      onPress={navigateToOcr}
      className="bg-primary border-0"
      iconContainerClassName="bg-white/20"
      iconColor="#ffffff"
      badgeClassName="bg-secondary border-0"
      badgeTextClassName="text-white"
      titleClassName="text-white"
      subtitleClassName="text-white/80"
    />
  );
};
