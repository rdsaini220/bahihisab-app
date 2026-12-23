import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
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
import {
  useAddShopMember,
  useRemoveShopMember,
  useShopMembers,
  useUpdateShopMember,
} from '@/features/team/api/useTeamApi';
import type { ShopMember, ShopRole } from '@/types/pos';
import { cn } from '@/utils/cn';

const STAFF_ROLES: Array<{ key: Exclude<ShopRole, 'owner'>; label: string }> = [
  { key: 'manager', label: 'Manager' },
  { key: 'cashier', label: 'Cashier' },
  { key: 'stock_manager', label: 'Stock Manager' },
  { key: 'accountant', label: 'Accountant' },
];

const PERMISSION_KEYS: Array<{ key: string; label: string }> = [
  { key: 'can_edit_price', label: 'Edit Selling Price' },
  { key: 'can_give_discount', label: 'Give Discounts' },
  { key: 'can_delete_bill', label: 'Void / Delete Bills' },
  { key: 'can_view_profit', label: 'View Profit Margins' },
];

export const TeamManagementScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const query = useShopMembers();
  const addMember = useAddShopMember();
  const updateMember = useUpdateShopMember();
  const removeMember = useRemoveShopMember();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Exclude<ShopRole, 'owner'>>('cashier');

  const [editingMember, setEditingMember] = useState<ShopMember | null>(null);
  const [editRole, setEditRole] = useState<Exclude<ShopRole, 'owner'>>('cashier');
  const [editPerms, setEditPerms] = useState<Record<string, boolean>>({});

  const handleInvite = async () => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      toast.error('Please enter a valid 10-digit mobile number.');
      return;
    }
    try {
      await addMember.mutateAsync({
        mobile_number: phone.trim().startsWith('+') ? phone.trim() : `+91${digits.slice(-10)}`,
        role,
      });
      setInviteOpen(false);
      setPhone('');
    } catch {
      // Toasted by hook
    }
  };

  const openEditDrawer = (member: ShopMember) => {
    if (member.role === 'owner') return;
    setEditingMember(member);
    setEditRole(member.role as Exclude<ShopRole, 'owner'>);
    setEditPerms({
      ...(member.effective_permissions as Record<string, boolean> | undefined),
      ...(member.permissions_json as Record<string, boolean> | undefined),
    });
  };

  const handleSaveEdit = async () => {
    if (!editingMember) return;
    try {
      await updateMember.mutateAsync({
        memberId: editingMember.id,
        role: editRole,
        permissions_json: editPerms,
      });
      setEditingMember(null);
    } catch {
      // Toasted by hook
    }
  };

  const handleRemove = async () => {
    if (!editingMember) return;
    try {
      await removeMember.mutateAsync({ memberId: editingMember.id });
      setEditingMember(null);
    } catch {
      // Toasted by hook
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
          ) : members.length === 0 ? (
            <EmptyState
              title="No staff members yet"
              description="Tap Add Staff to invite cashiers, managers, or stockkeepers."
            />
          ) : (
            members.map((m) => {
              const isOwner = m.role === 'owner';
              return (
                <Pressable
                  key={m.id}
                  disabled={isOwner}
                  onPress={() => openEditDrawer(m)}
                  className="flex-row items-center justify-between rounded-2xl border border-border bg-card p-4 active:opacity-75">
                  <View className="flex-1 pr-3">
                    <Text size="p2" className="font-bold text-foreground">
                      {m.user_name}
                    </Text>
                    <Text size="c1" variant="muted" style={{ fontVariant: ['tabular-nums'] }}>
                      {m.user_phone}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-2">
                    <View
                      className={cn(
                        'rounded-full px-3 py-1',
                        isOwner ? 'bg-secondary' : 'bg-emerald-soft'
                      )}>
                      <Text
                        size="c1"
                        className={cn(
                          'font-bold capitalize',
                          isOwner ? 'text-highlight' : 'text-primary'
                        )}>
                        {m.role.replace('_', ' ')}
                      </Text>
                    </View>
                    {!isOwner && (
                      <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
                    )}
                  </View>
                </Pressable>
              );
            })
          )}
        </AppContainer>
      </ScrollView>

      {/* Invite Staff Modal */}
      <Modal
        visible={inviteOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setInviteOpen(false)}>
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
                      active ? 'border-primary bg-emerald-soft' : 'border-border bg-muted'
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
              <Button
                variant="outline"
                label="Cancel"
                className="flex-1"
                onPress={() => setInviteOpen(false)}
              />
              <Button
                label="Add"
                className="flex-1"
                loading={addMember.isPending}
                onPress={() => void handleInvite()}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Staff Permissions Modal */}
      <Modal
        visible={Boolean(editingMember)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingMember(null)}>
        <View
          className="flex-1 items-center justify-center p-5"
          style={{ backgroundColor: isDark ? 'rgba(0,0,0,0.78)' : 'rgba(0,0,0,0.55)' }}>
          <View
            className={cn(
              'w-full gap-4 rounded-3xl bg-card p-5',
              isDark && 'border border-border/70'
            )}>
            <View className="flex-row items-center justify-between">
              <View>
                <Text size="s1" className="font-bold text-foreground">
                  {editingMember?.user_name}
                </Text>
                <Text size="c1" variant="muted">
                  {editingMember?.user_phone}
                </Text>
              </View>
              <Pressable onPress={() => setEditingMember(null)} hitSlop={8}>
                <Ionicons name="close" size={22} color={colors.mutedForeground} />
              </Pressable>
            </View>

            <View className="flex-row flex-wrap gap-2">
              {STAFF_ROLES.map((r) => {
                const active = editRole === r.key;
                return (
                  <Pressable
                    key={r.key}
                    onPress={() => setEditRole(r.key)}
                    className={cn(
                      'rounded-xl border px-3 py-2 active:opacity-70',
                      active ? 'border-primary bg-emerald-soft' : 'border-border bg-muted'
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

            <View className="overflow-hidden rounded-2xl border border-border">
              {PERMISSION_KEYS.map((perm, idx) => (
                <View
                  key={perm.key}
                  className={`flex-row items-center justify-between px-3.5 py-2.5 ${
                    idx > 0 ? 'border-t border-border/50' : ''
                  }`}>
                  <Text size="p2" className="text-foreground">
                    {perm.label}
                  </Text>
                  <Switch
                    value={Boolean(editPerms[perm.key])}
                    onValueChange={(v) =>
                      setEditPerms((prev) => ({ ...prev, [perm.key]: v }))
                    }
                    trackColor={{ false: colors.muted, true: colors.primary }}
                  />
                </View>
              ))}
            </View>

            <View className="flex-row gap-2.5 pt-1">
              <Button
                variant="danger"
                label="Remove"
                className="flex-1"
                loading={removeMember.isPending}
                onPress={() => void handleRemove()}
              />
              <Button
                label="Save Changes"
                className="flex-1"
                loading={updateMember.isPending}
                onPress={() => void handleSaveEdit()}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};
