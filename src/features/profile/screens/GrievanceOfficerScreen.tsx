import React from 'react';
import { Linking, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Button } from '@/components/ui/atoms/Button';
import { Spinner } from '@/components/ui/atoms/Spinner';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { ScreenFooter } from '@/components/ui/templates/ScreenFooter';
import { ScrollContainer } from '@/components/ui/templates/ScrollContainer';
import { useAppQuery } from '@/core/hooks/useAppQuery';
import { useTheme } from '@/core/hooks/useTheme';
import { GrievanceOfficerResponse } from '../types';

export const GrievanceOfficerScreen: React.FC = () => {
  const { colors } = useTheme();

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
    void Linking.openURL(`mailto:${email}?subject=DPDP%20Grievance%20Redressal%20Request`);
  };

  return (
    <ScreenContainer>
      <Header title="Grievance Redressal" showBackButton />

      <ScrollContainer showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
        {isLoading ? (
          <View className="items-center justify-center py-20">
            <Spinner size="large" />
            <Text variant="muted" size="p2" className="mt-4">
              Loading compliance details...
            </Text>
          </View>
        ) : null}

        {isError ? (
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
        ) : null}

        {officerData ? (
          <View>
            {/* Clean Open-Canvas Hero */}
            <View className="items-center px-2 pb-5 pt-2">
              <View className="mb-3 h-14 w-14 items-center justify-center rounded-2xl bg-emerald-soft">
                <Ionicons name="shield-checkmark-outline" size={26} color={colors.primary} />
              </View>
              <Text size="s1" className="text-center font-extrabold tracking-tight text-foreground">
                Data Protection & Redressal
              </Text>
              <Text size="p2" variant="muted" className="mt-1 max-w-xs text-center leading-5">
                Appointed under Section 13 of the Digital Personal Data Protection Act, 2023.
              </Text>
              <View className="mt-2.5 flex-row items-center rounded-full border border-border/50 bg-muted/45 px-3 py-1">
                <View
                  className="mr-1.5 h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: colors.primary }}
                />
                <Text size="c1" variant="muted" className="font-bold uppercase tracking-wider">
                  Official Fiduciary Channel
                </Text>
              </View>
            </View>

            {/* Open-Canvas Officer Details */}
            <View className="mb-5">
              <Text
                variant="muted"
                size="l2"
                className="mb-2.5 ml-1 text-xs font-bold uppercase tracking-wider">
                Designated Officer
              </Text>

              <View className="gap-3">
                <View className="flex-row items-center gap-3.5 py-0.5">
                  <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border/50 bg-muted/45">
                    <Ionicons name="person-outline" size={20} color={colors.foreground} />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text size="p2" className="font-bold text-foreground">
                      {officerData.officer_name}
                    </Text>
                    <Text size="c1" variant="muted" className="mt-0.5">
                      Chief Grievance Redressal Officer
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => handleEmailPress(officerData.email)}
                  className="flex-row items-center gap-3.5 rounded-xl py-0.5 active:opacity-75">
                  <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border/50 bg-muted/45">
                    <Ionicons name="mail-outline" size={20} color={colors.foreground} />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text size="c1" variant="muted">
                      Official Email
                    </Text>
                    <Text size="p2" variant="primary" className="mt-0.5 font-bold underline">
                      {officerData.email}
                    </Text>
                  </View>
                  <Ionicons name="open-outline" size={16} color={colors.primary} />
                </Pressable>

                <View className="flex-row items-center gap-3.5 py-0.5">
                  <View className="h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border/50 bg-muted/45">
                    <Ionicons name="business-outline" size={20} color={colors.foreground} />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text size="c1" variant="muted">
                      Jurisdiction Address
                    </Text>
                    <Text size="p2" className="mt-0.5 font-bold text-foreground">
                      {officerData.physical_address}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Side-by-Side Resolution Timelines */}
            <View className="mb-5">
              <Text
                variant="muted"
                size="l2"
                className="mb-2.5 ml-1 text-xs font-bold uppercase tracking-wider">
                Resolution Timelines
              </Text>
              <View className="flex-row gap-3">
                <View className="flex-1 rounded-2xl border border-border/60 bg-card p-3.5">
                  <View className="mb-2 h-9 w-9 items-center justify-center rounded-xl bg-emerald-soft">
                    <Ionicons name="time-outline" size={18} color={colors.primary} />
                  </View>
                  <Text size="c1" variant="muted">
                    Acknowledgment
                  </Text>
                  <Text size="s2" className="mt-0.5 font-extrabold text-foreground">
                    48 Hours
                  </Text>
                  <Text size="c1" variant="muted" className="mt-0.5">
                    Upon receipt
                  </Text>
                </View>

                <View className="flex-1 rounded-2xl border border-border/60 bg-card p-3.5">
                  <View className="mb-2 h-9 w-9 items-center justify-center rounded-xl bg-emerald-soft">
                    <Ionicons name="checkmark-done-circle-outline" size={18} color={colors.primary} />
                  </View>
                  <Text size="c1" variant="muted">
                    Resolution SLA
                  </Text>
                  <Text size="s2" className="mt-0.5 font-extrabold text-foreground">
                    30 Days
                  </Text>
                  <Text size="c1" variant="muted" className="mt-0.5">
                    Max 90 days limit
                  </Text>
                </View>
              </View>
            </View>

            {/* Open-Canvas Statutory Rights */}
            {officerData.statutory_rights && officerData.statutory_rights.length > 0 ? (
              <View className="mb-4">
                <Text
                  variant="muted"
                  size="l2"
                  className="mb-2.5 ml-1 text-xs font-bold uppercase tracking-wider">
                  Your Rights as a Data Principal
                </Text>
                <View className="gap-3">
                  {officerData.statutory_rights.map((right, index) => (
                    <View key={`${index}`} className="flex-row items-start gap-3 py-0.5">
                      <View className="mt-0.5 h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-soft">
                        <Text size="c1" variant="primary" className="font-extrabold">
                          {index + 1}
                        </Text>
                      </View>
                      <Text size="p2" className="flex-1 leading-5 text-foreground">
                        {right}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {/* Legal Footnote */}
            {officerData.governing_law ? (
              <Text size="c1" variant="muted" className="mt-2 px-2 text-center leading-4">
                {officerData.governing_law}
              </Text>
            ) : null}
          </View>
        ) : null}
      </ScrollContainer>

      {officerData ? (
        <ScreenFooter>
          <Button
            variant="primary"
            label="Email Grievance Officer"
            icon={<Ionicons name="mail-outline" size={18} color={colors.white} />}
            onPress={() => handleEmailPress(officerData.email)}
            className="w-full rounded-full"
          />
        </ScreenFooter>
      ) : null}
    </ScreenContainer>
  );
};
