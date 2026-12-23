import React from 'react';
import { useRouter } from 'expo-router';
import { toast } from '@/components/primitives/toast';
import { routes } from '@/core/navigation/routes';
import { useAuthStore } from '@/core/store/auth.store';
import { SettingsHubScreen } from '@/features/settings/screens/SettingsHubScreen';

export default function SettingsTabRoute() {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);

  const handleNavigate = (
    target: 'shop_profile' | 'team' | 'invoice_designer' | 'printer' | 'subscription' | 'alerts'
  ) => {
    switch (target) {
      case 'shop_profile':
        router.push(routes.settings.shopProfile);
        break;
      case 'team':
        router.push(routes.settings.team);
        break;
      case 'invoice_designer':
        router.push(routes.settings.designer);
        break;
      case 'printer':
        toast.info('Bluetooth thermal printer pairing will appear here when a 58mm/80mm printer is in range.');
        break;
      case 'subscription':
        router.push(routes.settings.subscription);
        break;
      case 'alerts':
        router.push(routes.products.alerts());
        break;
    }
  };

  const handleLogout = () => {
    logout();
    router.replace(routes.auth.login);
  };

  return <SettingsHubScreen onNavigate={handleNavigate} onLogout={handleLogout} />;
}
