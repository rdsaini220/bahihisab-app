import React, { memo } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { LandscapeBackground } from '@/components/ui/atoms/LandscapeBackground';
import { useTheme } from '@/core/hooks/useTheme';
import { useProfileHeader } from '../hooks/useProfileHeader';
import { VerificationModal } from './VerificationModal';

export const ProfileHeader = memo(() => {
  const { colors } = useTheme();
  const { user, verifyModal, openVerifyModal, closeVerifyModal } = useProfileHeader();

  const userName = user?.name || 'User';
  const userEmail = user?.email || 'No email provided';
  const userPhone = user?.phone || 'No phone verified';

  return (
    <View className="mb-2">
      <View className="bg-muted/70 relative mb-3 w-full overflow-hidden rounded-none border border-transparent p-6">
        <LandscapeBackground />

        {/* Top Section: Avatar and User Info */}
        <View className="mb-6 flex-row items-center">
          <View className="mr-5">
            <Avatar
              source={user?.avatar?.url || undefined}
              name={userName}
              size="2xl"
              className="border-primary/10 border"
            />
          </View>
          <View className="flex-1">
            <Text variant="default" size="s2" className="text-foreground mb-1 font-extrabold">
              {userName}
            </Text>

            <View className="mt-1 flex-row items-center">
              <Text variant="muted" size="p1" className="mr-1.5 text-xs" numberOfLines={1}>
                {userEmail}
              </Text>
              {user?.is_email_verified ? (
                <Ionicons name="checkmark-circle" size={12} color={colors.primary} />
              ) : (
                user?.email && (
                  <TouchableOpacity
                    onPress={() => openVerifyModal('email', user.email)}
                    activeOpacity={0.7}
                    className="bg-warning/10 border-warning/20 rounded-sm border px-1.5 py-0.5">
                    <Text size="l2" className="text-warning text-[8px] font-black uppercase">
                      Verify
                    </Text>
                  </TouchableOpacity>
                )
              )}
            </View>

            <View className="mt-1 flex-row items-center">
              <Text variant="muted" size="p2" className="mr-1.5 text-xs" numberOfLines={1}>
                {userPhone}
              </Text>
              {user?.is_phone_verified ? (
                <Ionicons name="checkmark-circle" size={12} color={colors.primary} />
              ) : (
                user?.phone && (
                  <TouchableOpacity
                    onPress={() => openVerifyModal('phone', user.phone!)}
                    activeOpacity={0.7}
                    className="bg-warning/10 border-warning/20 rounded-sm border px-1.5 py-0.5">
                    <Text size="l2" className="text-warning text-[8px] font-black uppercase">
                      Verify
                    </Text>
                  </TouchableOpacity>
                )
              )}
            </View>
          </View>
        </View>

        {/* Bottom Section: Plan and Status */}
        <View className="flex-row justify-start">
          <View className="bg-background/60 border-border/40 mx-1.5 flex-1 flex-row items-center justify-center rounded-2xl border py-4">
            <View className="bg-success mr-2 h-1.5 w-1.5 rounded-full" />
            <Text
              size="l2"
              className="text-foreground text-[10px] font-bold tracking-wider uppercase">
              {user?.plan || 'FREE'} PLAN
            </Text>
          </View>
          <View className="bg-background/60 border-border/40 mx-1.5 flex-1 items-center justify-center rounded-2xl border py-4">
            <Text size="l2" className="text-primary text-[10px] font-bold tracking-wider uppercase">
              {user?.status || 'ACTIVE'}
            </Text>
          </View>
        </View>
      </View>

      <VerificationModal
        isOpen={verifyModal.isOpen}
        onClose={closeVerifyModal}
        type={verifyModal.type}
        identifier={verifyModal.identifier}
      />
    </View>
  );
});

ProfileHeader.displayName = 'ProfileHeader';
