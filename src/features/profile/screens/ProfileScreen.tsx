import React, { useCallback, useEffect } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/core/hooks/useTheme';
import { useAppDialog } from '@/core/alert-dialog/useAppDialogStore';
import { useLogout } from '@/features/auth/hooks/useLogout';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { ProfileHeader } from '../components/ProfileHeader';
import { ProfileMenuSection } from '../components/ProfileMenu';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import { useAuthStore } from '@/core/store/auth.store';
import { User } from '@/features/auth/types';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { getAppVersion, getBuildVersion } from '@/features/app-update/utils/appVersion';
import { routes } from '@/core/navigation/routes';
import { LEGAL_CONSTANTS } from '../constants';

export const ProfileScreen: React.FC = () => {
  const router = useRouter();
  const { colors: themeColors } = useTheme();
  const { handleLogout, isPending } = useLogout();
  const { confirm } = useAppDialog();
  const setUser = useAuthStore((state) => state.setUser);

  const handleLogoutPress = useCallback(() => {
    if (isPending) return;
    confirm({
      title: 'Log Out',
      description: 'Are you sure you want to log out of BahiPen?',
      confirmLabel: 'Log Out',
      cancelLabel: 'Cancel',
      destructive: true,
      onConfirm: handleLogout,
    });
  }, [confirm, handleLogout, isPending]);

  const { data: profileResponse } = useAppQuery<{ user: User }>({
    queryKey: ['userProfile'],
    endpoint: '/auth/profile',
    policy: 'detail',
  });

  useEffect(() => {
    if (profileResponse?.user) {
      setUser(profileResponse.user);
    }
  }, [profileResponse, setUser]);

  const accountItems = [
    {
      label: 'Personal Info',
      subLabel: 'Update your personal details',
      icon: 'person-outline' as const,
      onPress: () => router.push(routes.profile.personalInfo),
    },
    {
      label: 'Change Password',
      subLabel: 'Update security settings',
      icon: 'lock-closed-outline' as const,
      onPress: () => router.push(routes.profile.changePassword),
    },
    {
      label: 'Change email or phone',
      subLabel: 'Manage contact details',
      icon: 'phone-portrait-outline' as const,
      onPress: () => router.push(routes.profile.changeContact),
    }
  ];

  const generalItems = [
    {
      label: 'Preferences',
      subLabel: 'Language, Theme, Notifications',
      icon: 'settings-outline' as const,
      onPress: () => router.push(routes.profile.preferences),
    },
    {
      label: 'Create a group',
      subLabel: 'Start sharing expenses',
      icon: 'receipt-outline' as const,
      onPress: () => router.push(routes.group.create),
    },
    {
      label: 'Add a friend',
      subLabel: 'Invite contacts to Bahipen',
      icon: 'add-outline' as const,
      onPress: () => router.push(routes.contacts.list({ mode: 'addFriend' })),
    },
    {
      label: 'All Transactions',
      subLabel: 'View your complete history',
      icon: 'list-outline' as const,
      onPress: () => router.push(routes.transaction.all),
    },
  ];

  const aboutItems = [
    {
      label: 'Help Center',
      subLabel: 'FAQs and support tickets',
      icon: 'help-circle-outline' as const,
      onPress: () => WebBrowser.openBrowserAsync(LEGAL_CONSTANTS.CONTACT_US_URL),
    },
    {
      label: 'About BahiPen',
      subLabel: 'Learn more about us',
      icon: 'information-circle-outline' as const,
      onPress: () => WebBrowser.openBrowserAsync(LEGAL_CONSTANTS.ABOUT_URL),
    },
    {
      label: 'Privacy Policy',
      subLabel: 'How we handle your data',
      icon: 'shield-outline' as const,
      onPress: () => WebBrowser.openBrowserAsync(LEGAL_CONSTANTS.PRIVACY_POLICY_URL),
    },
    {
      label: 'Terms & Conditions',
      subLabel: 'Our rules and guidelines',
      icon: 'document-text-outline' as const,
      onPress: () => WebBrowser.openBrowserAsync(LEGAL_CONSTANTS.TERMS_URL),
    },
    {
      label: 'Grievance',
      subLabel: 'Data Protection Officer & Statutory Rights',
      icon: 'shield-checkmark-outline' as const,
      onPress: () => router.push(routes.profile.grievanceOfficer),
    },
    {
      label: 'Export My Data',
      subLabel: 'Download personal data archive',
      icon: 'cloud-download-outline' as const,
      onPress: () => router.push(routes.profile.exportData),
    },
    {
      label: 'Delete Account',
      subLabel: 'Permanently remove account & data',
      icon: 'trash-outline' as const,
      onPress: () => router.push(routes.profile.deleteAccount),
    },
  ];

  return (
    <ScreenContainer>
      <Header
        variant="navigation"
        title="Profile"
        showBackButton={true}
        className="bg-muted/70 border-0"
      />
      <ScrollContainer
        hasTabNavigation={true}
        showsVerticalScrollIndicator={false}
        horizontalPadding={0}
      >
        <ProfileHeader />
        <AppContainer>
          <View className="mt-2">
            <ProfileMenuSection title="Account" items={accountItems} />
            <ProfileMenuSection title="Preferences" items={generalItems} />
            <ProfileMenuSection title="Support & About" items={aboutItems} />
          </View>

          <View className="items-center pt-2 pb-2">
            <Button
              variant="outline"
              label="Log Out"
              onPress={handleLogoutPress}
              loading={isPending}
              disabled={isPending}
              icon={<Ionicons name="log-out-outline" size={20} color={themeColors.error} />}
              className="border-error/70 active:bg-error/20 w-full"
              labelClassName="text-error"
            />
          </View>
          <View className="pointer-events-none w-full items-center py-2">
            <Text
              variant="muted"
              size="l1"
              className="font-medium tracking-widest uppercase opacity-60">
              {getBuildVersion()}
              {getAppVersion()}
            </Text>
          </View>
        </AppContainer>
      </ScrollContainer>
    </ScreenContainer>
  );
};
