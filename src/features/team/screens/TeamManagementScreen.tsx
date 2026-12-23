import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { toast } from '@/components/primitives/toast';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { httpClient } from '@/core/lib/axios';
import { useShopMembers } from '@/features/team/api/useTeamApi';
import type { ShopRole } from '@/types/pos';
import { cn } from '@/utils/cn';

const STAFF_ROLES: Array<{ key: Exclude<ShopRole, 'owner'>; label: string }> = [
  { key: 'manager', label: 'Manager' },
  { key: 'cashier', label: 'Cashier' },
  { key: 'stock_manager', label: 'Stock Manager' },
  { key: 'accountant', label: 'Accountant' },
];

export const TeamManagementScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const query = useShopMembers();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Exclude<ShopRole, 'owner'>>('cashier');
  const [saving, setSaving] = useState(false);

  const handleInvite = async () => {
    const cleanPhone = phone.trim();
    if (cleanPhone.length < 10) {
      toast.error('Please enter a valid mobile number.');
      return;
    }
    setSaving(true);
    try {
      await httpClient.post('/shops/me/members', {
        phone: cleanPhone.startsWith('+') ? cleanPhone : `+91${cleanPhone}`,
        name: name.trim() || undefined,
        role,
      });
      toast.success('Staff member added');
      setInviteOpen(false);
      setPhone('');
      setName('');
      await query.refetch();
    } catch {
      toast.error('Failed to add staff member (check plan limit).');
    } finally {
      setSaving(false);
    }
  };

  const members = query.data ?? [];

  return (
    <ScreenContainer>
      <Header
        title="Team & Roles"
        showBackButton
        rightActions={
          <Pressable
            onPress={() => setInviteOpen(true)}
            className="min-h-10 flex-row items-center gap-1 rounded-full bg-primary px-3.5 py-2 active:opacity-70">
            <Ionicons name="add" size={18} color={colors.white} />
            <Text size="l1" className="font-bold text-white">
              Add Staff
            </Text>
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-3 pt-3">
          {query.isLoading ? (
            <LoadingState />
          ) : query.isError ? (
            <EmptyState
              type="error"
              title="Failed to load team"
              description={query.error?.message || 'Retry shortly.'}
              actionLabel="Retry"
              onAction={() => query.refetch()}
            />
          ) : (
            members.map((m) => (
              <View
                key={m.id}
                className="flex-row items-center justify-between rounded-2xl border border-border bg-card p-4">
                <View className="flex-1 pr-3">
                  <Text size="p2" className="font-bold text-foreground">
                    {m.user_name}
                  </Text>
                  <Text size="c1" variant="muted" style={{ fontVariant: ['tabular-nums'] }}>
                    {m.user_phone}
                  </Text>
                </View>
                <View className="rounded-full bg-primary/10 px-3 py-1">
                  <Text size="c1" variant="primary" className="font-bold capitalize">
                    {m.role.replace('_', ' ')}
                  </Text>
                </View>
              </View>
            ))
          )}
        </AppContainer>
      </ScrollView>

      <Modal visible={inviteOpen} transparent animationType="fade" onRequestClose={() => setInviteOpen(false)}>
        <View
          className="flex-1 items-center justify-center p-5"
          style={{ backgroundColor: isDark ? 'rgba(0,0,0,0.78)' : 'rgba(0,0,0,0.55)' }}>
          <View
            className={cn(
              'w-full gap-4 rounded-3xl bg-card p-5',
              isDark && 'border border-border/70'
            )}>
            <Text size="s1" className="font-bold text-foreground">
              Add Staff Member
            </Text>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Staff name (optional)"
              placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
              className="min-h-12 rounded-2xl border border-border bg-muted px-4 text-sm text-foreground"
            />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="10-digit mobile number"
              placeholderTextColor={isDark ? colors.dark.mutedForeground : colors.mutedForeground}
              className="min-h-12 rounded-2xl border border-border bg-muted px-4 text-sm text-foreground"
            />

            <View className="flex-row flex-wrap gap-2">
              {STAFF_ROLES.map((r) => {
                const active = role === r.key;
                return (
                  <Pressable
                    key={r.key}
                    onPress={() => setRole(r.key)}
                    className={cn(
                      'rounded-xl border px-3 py-2 active:opacity-70',
                      active ? 'border-primary bg-primary/10' : 'border-border bg-muted'
                    )}>
                    <Text
                      size="c1"
                      className={cn('font-semibold', active ? 'text-primary' : 'text-foreground')}>
                      {r.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View className="flex-row gap-2.5 pt-2">
              <Button variant="outline" label="Cancel" className="flex-1" onPress={() => setInviteOpen(false)} />
              <Button label="Add" className="flex-1" loading={saving} onPress={() => void handleInvite()} />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};
