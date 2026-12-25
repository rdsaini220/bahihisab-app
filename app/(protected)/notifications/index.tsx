import React from 'react';
import { useRouter } from 'expo-router';
import { NotificationsScreen } from '@/features/notifications/screens/NotificationsScreen';

export default function NotificationsRoute() {
  const router = useRouter();
  return <NotificationsScreen onBack={() => router.back()} />;
}
