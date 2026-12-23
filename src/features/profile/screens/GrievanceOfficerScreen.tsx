import React from 'react';
import { View, Linking, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { Header } from '@/components/ui/organisms/Header';
import { Text } from '@/components/ui/atoms/Text';
import { Button } from '@/components/ui/atoms/Button';
import { Spinner } from '@/components/ui/atoms/Spinner';
import { EmptyState } from '@/components/feedback/EmptyState';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import { useTheme } from '@/core/hooks/useTheme';
import { SimpleCard } from '../components/SimpleCard';
import { GrievanceOfficerResponse } from '../types';

export const GrievanceOfficerScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const foreground = isDark ? colors.white : colors.dark[1];

  const {
    data: officerData,
    isLoading,
    isError,
    error,
    refetch,
  } = useAppQuery<GrievanceOfficerResponse>({
    queryKey: ['grievanceOfficer'],
    endpoint: '/public/legal/grievance-officer',
    policy: 'static',
    requireAuth: false,
  });

  const handleEmailPress = (email: string) => {
    Linking.openURL(`mailto:${email}?subject=DPDP%20Grievance%20Redressal%20Request`);
  };

  return (
    <ScreenContainer>
      <Header title="Grievance Redressal" showBackButton />

      <ScrollContainer className="py-4">
        {isLoading && (
          <View className="items-center justify-center py-20">
            <Spinner size="large" />
            <Text variant="muted" size="p2" className="mt-4">
              Loading compliance details...
            </Text>
          </View>
        )}

        {isError && (
          <EmptyState
            type="error"
            title="Failed to Load Details"
            description={
              error?.message ||
              'Unable to load Grievance Officer details. Please check your connection.'
            }
            actionLabel="Try Again"
            onAction={refetch}
          />
        )}

        {officerData && (
          <View>
            {/* Hero Compliance Card */}
            <SimpleCard variant="primary" className="items-center">
              <View className="mb-3 h-11 w-11 items-center justify-center rounded-sm bg-primary/10 border border-primary/20">
                <Ionicons name="shield-checkmark-outline" size={22} color={colors.primary} />
              </View>
              <Text size="s2" className="text-foreground mb-1 text-center font-bold">
                Data Protection & Redressal
              </Text>
              <Text size="p2" variant="muted" className="max-w-[320px] text-center leading-relaxed">
                Appointed pursuant to Section 13 of the Digital Personal Data Protection (DPDP) Act,
                2023 and DPDP Rules, 2025.
              </Text>
              <View className="border-border/40 bg-card mt-3 flex-row items-center rounded-full border px-3 py-1">
                <View className="bg-primary mr-1.5 h-2 w-2 rounded-full" />
                <Text size="l2" variant="muted" className="font-semibold tracking-wider uppercase">
                  Official Fiduciary Channel
                </Text>
              </View>
            </SimpleCard>

            {/* Officer Details Card */}
            <SimpleCard title="Designated Officer Details">
              <View className="mb-3.5 flex-row items-center">
                <View className="mr-4 h-11 w-11 items-center justify-center rounded-sm bg-muted/40 border border-border/40">
                  <Ionicons name="person-outline" size={22} color={foreground} />
                </View>
                <View className="flex-1">
                  <Text size="p1" className="text-foreground font-bold">
                    {officerData.officer_name}
                  </Text>
                  <Text size="p2" variant="muted" className="mt-0.5 text-xs">
                    Chief Grievance Redressal Officer
                  </Text>
                </View>
              </View>

              <View className="border-border/40 bg-muted/30 rounded-sm border p-3.5">
                <View className="mb-3 flex-row items-center">
                  <View className="mr-4 h-11 w-11 items-center justify-center rounded-sm bg-muted/40 border border-border/40">
                    <Ionicons name="mail-outline" size={22} color={foreground} />
                  </View>
                  <View className="flex-1">
                    <Text size="p2" variant="muted" className="text-xs">
                      Official Email
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleEmailPress(officerData.email)}
                      activeOpacity={0.7}>
                      <Text size="p2" variant="primary" className="font-bold underline mt-0.5">
                        {officerData.email}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View className="flex-row items-center">
                  <View className="mr-4 h-11 w-11 items-center justify-center rounded-sm bg-muted/40 border border-border/40">
                    <Ionicons name="business-outline" size={22} color={foreground} />
                  </View>
                  <View className="flex-1">
                    <Text size="p2" variant="muted" className="text-xs">
                      Jurisdiction Address
                    </Text>
                    <Text size="p2" className="text-foreground font-bold mt-0.5">
                      {officerData.physical_address}
                    </Text>
                  </View>
                </View>
              </View>
            </SimpleCard>

            {/* Resolution Timelines */}
            <SimpleCard title="Statutory Resolution Timelines">
              <View className="flex-row gap-x-2">
                {/* Acknowledgment */}
                <View className="border-border/40 bg-muted/20 mr-2 flex-1 rounded-sm border p-3.5">
                  <View className="mb-2.5 h-11 w-11 items-center justify-center rounded-sm bg-muted/40 border border-border/40">
                    <Ionicons name="time-outline" size={22} color={foreground} />
                  </View>
                  <Text size="p2" variant="muted" className="text-xs">
                    Acknowledgment
                  </Text>
                  <Text size="p2" className="text-foreground mt-0.5 font-bold">
                    Within 48 Hrs
                  </Text>
                  <Text size="p2" variant="muted" className="mt-0.5 text-[10px]">
                    Upon receipt
                  </Text>
                </View>

                {/* Resolution */}
                <View className="border-border/40 bg-muted/20 flex-1 rounded-sm border p-3.5">
                  <View className="mb-2.5 h-11 w-11 items-center justify-center rounded-sm bg-muted/40 border border-border/40">
                    <Ionicons name="checkmark-done-circle-outline" size={22} color={foreground} />
                  </View>
                  <Text size="p2" variant="muted" className="text-xs">
                    Resolution SLA
                  </Text>
                  <Text size="p2" className="text-foreground mt-0.5 font-bold">
                    Within 30 Days
                  </Text>
                  <Text size="p2" variant="muted" className="mt-0.5 text-[10px]">
                    Max 90 days statutory
                  </Text>
                </View>
              </View>
            </SimpleCard>

            {/* Statutory Rights List */}
            {officerData.statutory_rights && officerData.statutory_rights.length > 0 && (
              <SimpleCard title="Your Rights as a Data Principal">
                <View className="space-y-2">
                  {officerData.statutory_rights.map((right, index) => (
                    <View
                      key={index}
                      className="border-border/40 bg-muted/20 mb-2.5 flex-row items-center rounded-sm border p-3">
                      <View className="mr-4 h-11 w-11 items-center justify-center rounded-sm bg-muted/40 border border-border/40">
                        <Text size="p2" className="text-foreground font-bold">
                          {index + 1}
                        </Text>
                      </View>
                      <Text size="p2" className="text-foreground flex-1 leading-relaxed">
                        {right}
                      </Text>
                    </View>
                  ))}
                </View>
              </SimpleCard>
            )}

            {/* Legal Footnote */}
            <Text size="l2" variant="muted" className="mb-4 text-center leading-relaxed">
              {officerData.governing_law}
            </Text>
          </View>
        )}
      </ScrollContainer>

      {/* Floating Action Button */}
      {officerData && (
        <ScreenFooter>
          <Button
            variant="primary"
            label="Email Grievance Officer"
            icon={<Ionicons name="mail-outline" size={18} color={colors.white} />}
            onPress={() => handleEmailPress(officerData.email)}
            className="w-full rounded-sm"
          />
        </ScreenFooter>
      )}
    </ScreenContainer>
  );
};
