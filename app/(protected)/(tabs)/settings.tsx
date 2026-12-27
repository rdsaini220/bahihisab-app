import React from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { toast } from '@/components/primitives/toast';
import { routes } from '@/core/navigation/routes';
import { useLogout } from '@/features/auth/hooks/useLogout';
import { LEGAL_CONSTANTS, openLegalLink } from '@/features/profile/constants';
import {
  SettingsHubScreen,
  type SettingsMenuTarget,
} from '@/features/settings/screens/SettingsHubScreen';

export default function SettingsTabRoute() {
  const router = useRouter();
  const { t } = useTranslation();
  const { handleLogout: callLogout } = useLogout();

  const handleNavigate = (target: SettingsMenuTarget) => {
    switch (target) {
      case 'reports':
        router.navigate(routes.tabs.reports);
        break;
      case 'analytics':
        router.push(routes.reports.analytics);
        break;
      case 'insights':
        router.push(routes.reports.insights);
        break;
      case 'expenses':
        router.push(routes.expenses.hub);
        break;
      case 'sales_invoices':
        router.push(routes.billing.invoices);
        break;
      case 'estimates':
        router.push(routes.billing.estimatesReturns);
        break;
      case 'purchases':
        router.push(routes.purchases.list);
        break;
      case 'notifications':
        router.push(routes.notifications);
        break;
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
      case 'audit_logs':
        router.push(routes.settings.auditLogs);
        break;
      case 'help_center':
        void openLegalLink(
          LEGAL_CONSTANTS.CONTACT_US_URL,
          t('settings.menu.help_center.title'),
          t('settings.legalSoon', { title: t('settings.menu.help_center.title') })
        );
        break;
      case 'about':
        void openLegalLink(
          LEGAL_CONSTANTS.ABOUT_URL,
          t('settings.menu.about.title', { name: 'BahiHisab' }),
          t('settings.legalSoon', { title: t('settings.menu.about.title', { name: 'BahiHisab' }) })
        );
        break;
      case 'privacy_policy':
        void openLegalLink(
          LEGAL_CONSTANTS.PRIVACY_POLICY_URL,
          t('settings.menu.privacy_policy.title'),
          t('settings.legalSoon', { title: t('settings.menu.privacy_policy.title') })
        );
        break;
      case 'terms':
        void openLegalLink(
          LEGAL_CONSTANTS.TERMS_URL,
          t('settings.menu.terms.title'),
          t('settings.legalSoon', { title: t('settings.menu.terms.title') })
        );
        break;
      case 'grievance':
        router.push(routes.profile.grievanceOfficer);
        break;
      case 'export_data':
        router.push(routes.profile.exportData);
        break;
      case 'delete_account':
        router.push(routes.profile.deleteAccount);
        break;
    }
  };

  const handleLogout = () => {
    // ProtectedLayout automatically redirects to Login once useLogout clears auth state in onSettled.
    callLogout();
  };

  return <SettingsHubScreen onNavigate={handleNavigate} onLogout={handleLogout} />;
}
