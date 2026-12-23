import React from 'react';
import { useRouter } from 'expo-router';
import { useErrorStore } from '@/core/store/error.store';
import { GlobalErrorScreen } from '@/features/error/screens/GlobalErrorScreen';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { Header } from '@/components/ui/organisms/Header';
import { useAuthStore } from '@/core/store/auth.store';

export default function ErrorTabScreen() {
  const router = useRouter();
  const { title, message, clearError } = useErrorStore();
  const user = useAuthStore((state) => state.user);

  const handleDismiss = () => {
    clearError();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/home');
    }
  };

  return (
    <ScreenContainer includeSafeArea={false} horizontalPadding={0}>
      <Header
        variant="dashboard"
        userName={user?.name || 'Oops!'}
        profileImage={user?.avatar?.url}
        unreadNotifications={false}
        className='border-0'
      />
      <GlobalErrorScreen
        title={title || undefined}
        message={message || undefined}
        onRetry={handleDismiss}
        buttonLabel="Understood"
        includeTopInset={false}
      />
    </ScreenContainer>
  );
}
