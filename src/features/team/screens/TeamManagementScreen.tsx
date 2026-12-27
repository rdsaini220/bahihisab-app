import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { toast } from '@/components/primitives/toast';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { KeyboardSheet } from '@/components/ui/modals/KeyboardSheet';
import { Header } from '@/components/ui/organisms/Header';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { BRAND_CONFIG } from '@/core/config/brand';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
import { useTheme } from '@/core/hooks/useTheme';
import { useShopSession } from '@/core/providers/ShopProvider';
import { isUpgradeRequiredError } from '@/core/store/upgradePrompt.store';
import { getApiErrorMessage } from '@/core/utils/apiError';
import { INDIAN_MOBILE_REGEX } from '@/features/auth/schemas/phoneAuth.schema';
import {
  useAddShopMember,
  useRemoveShopMember,
  useShopMembers,
  useUpdateShopMember,
} from '@/features/team/api/useTeamApi';
import { openStaffWhatsAppInvite, shareStaffInviteText } from '@/features/team/utils/staffInvite';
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
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const { normalScrollStyle } = useSafeAreaPadding();
  const { activeShop } = useShopSession();
  const shopName = activeShop?.name ?? BRAND_CONFIG.name;

  const query = useShopMembers();
  const addMember = useAddShopMember();
  const updateMember = useUpdateShopMember();
  const removeMember = useRemoveShopMember();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Exclude<ShopRole, 'owner'>>('cashier');
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [invitedMember, setInvitedMember] = useState<ShopMember | null>(null);
  const [editingMember, setEditingMember] = useState<ShopMember | null>(null);
  const [editRole, setEditRole] = useState<Exclude<ShopRole, 'owner'>>('cashier');
  const [editPerms, setEditPerms] = useState<Record<string, boolean>>({});

  const phoneDigits = phone.replace(/\D/g, '').slice(0, 10);
  const isPhoneValid = INDIAN_MOBILE_REGEX.test(phoneDigits);
  const isPhoneInvalid = phoneDigits.length > 0 && !/^[6-9]/.test(phoneDigits);

  const handleInvite = async () => {
    setInviteError(null);
    const cleanName = staffName.trim();
    if (cleanName.length < 2) {
      setInviteError('Please enter staff member name.');
      return;
    }
    if (!isPhoneValid) {
      setInviteError('Invalid mobile number');
      return;
    }
    try {
      const created = await addMember.mutateAsync({
        name: cleanName,
        mobile_number: `+91${phoneDigits}`,
        role,
      });
      setInviteOpen(false);
      setStaffName('');
      setPhone('');
      setInviteError(null);
      setInvitedMember(created);
    } catch (err) {
      if (isUpgradeRequiredError(err).isUpgrade) {
        // Close Add Staff sheet so the global UpgradePlanModal displays cleanly
        setInviteOpen(false);
        return;
      }
      setInviteError(getApiErrorMessage(err, 'Could not add staff member.'));
    }
  };

  const handleSendWhatsApp = async (member: ShopMember) => {
    try {
      await openStaffWhatsAppInvite({
        staffName: member.user_name,
        staffPhone: member.user_phone,
        shopName,
        role: member.role,
      });
    } catch {
      toast.error('Could not open WhatsApp.');
    }
  };

  const handleShareInvite = async (member: ShopMember) => {
    try {
      await shareStaffInviteText({
        staffName: member.user_name,
        staffPhone: member.user_phone,
        shopName,
        role: member.role,
      });
    } catch {
      // Dismissed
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
        title={t('team.title')}
        showBackButton
        rightActions={
          <Pressable
            onPress={() => setInviteOpen(true)}
            className="min-h-10 flex-row items-center gap-1 rounded-full bg-primary px-3.5 py-2 active:opacity-70">
            <Ionicons name="add" size={18} color={colors.white} />
            <Text size="l1" className="font-bold text-white">
              {t('team.addStaff')}
            </Text>
          </Pressable>
        }
      />

      <ScrollView contentContainerStyle={normalScrollStyle}>
        <AppContainer className="gap-3 pt-4">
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
              description="Tap Add Staff to create staff account & share WhatsApp invite."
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
                  <View className="min-w-0 flex-1 pr-3">
                    <Text size="p2" numberOfLines={1} className="font-bold text-foreground">
                      {m.user_name}
                    </Text>
                    <Text size="c1" variant="muted" style={{ fontVariant: ['tabular-nums'] }}>
                      {m.user_phone}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2">
                    {!isOwner && (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          void handleSendWhatsApp(m);
                        }}
                        hitSlop={6}
                        accessibilityLabel={`Send WhatsApp invite to ${m.user_name}`}
                        className="h-8 w-8 items-center justify-center rounded-full bg-emerald-soft active:opacity-70">
                        <Ionicons name="logo-whatsapp" size={16} color={colors.primary} />
                      </Pressable>
                    )}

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

      {/* Add Staff Member Bottom Sheet (Name + Mobile + Role) */}
      <KeyboardSheet
        visible={inviteOpen}
        onClose={() => setInviteOpen(false)}
        header={
          <View className="mb-4 flex-row items-center justify-between">
            <View>
              <Text size="s1" className="font-bold text-foreground">
                {t('team.addStaffTitle')}
              </Text>
              <Text size="c1" variant="muted" className="mt-0.5">
                Account auto-creates so they can login via OTP
              </Text>
            </View>
            <Pressable onPress={() => { setInviteError(null); setInviteOpen(false); }} className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
              <Ionicons name="close" size={20} color={colors.foreground} />
            </Pressable>
          </View>
        }>
        <View className="gap-3.5">
          <View className="gap-1.5">
            <Text size="c1" className="font-semibold text-foreground">
              {t('team.fullName')}
            </Text>
            <Input
              value={staffName}
              onChangeText={setStaffName}
              autoCapitalize="words"
              placeholder="e.g. Ramesh Kumar"
              leftIcon="person-outline"
              className="min-h-13 rounded-xl bg-muted/40"
            />
          </View>

          <View className="gap-1.5">
            <Text size="c1" className="font-semibold text-foreground">
              {t('team.mobileNumber')}
            </Text>
            <Input
              value={phoneDigits}
              onChangeText={(text) => setPhone(text.replace(/\D/g, '').slice(0, 10))}
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="9876543210"
              className="min-h-13 rounded-xl bg-muted/40"
              leftSlot={
                <View className="flex-row items-center gap-1.5 pr-1">
                  <Text size="p2" className="font-bold text-foreground">+91</Text>
                  <View className="h-5 w-px bg-border" />
                </View>
              }
              rightSlot={
                isPhoneValid ? (
                  <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                ) : isPhoneInvalid ? (
                  <Ionicons name="alert-circle" size={20} color={colors.error} />
                ) : undefined
              }
            />
            {isPhoneInvalid ? (
              <Text size="c1" className="ml-1 font-semibold text-error">
                Invalid mobile number
              </Text>
            ) : null}
          </View>

          <View className="gap-1.5">
            <Text size="c1" className="font-semibold text-foreground">
              {t('team.selectRole')}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {STAFF_ROLES.map((r) => {
                const active = role === r.key;
                return (
                  <Pressable
                    key={r.key}
                    onPress={() => setRole(r.key)}
                    className={cn(
                      'rounded-xl border px-3.5 py-2 active:opacity-70',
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
          </View>

          {inviteError ? (
            <View className="flex-row items-center gap-2 rounded-xl border border-error/25 bg-error-soft px-3 py-2.5">
              <Ionicons name="alert-circle-outline" size={16} color={colors.errorDark} />
              <Text size="c1" className="flex-1 font-semibold text-error-dark">
                {inviteError}
              </Text>
            </View>
          ) : null}

          <View className="flex-row gap-2.5 pt-1">
            <Button variant="outline" label="Cancel" className="flex-1" onPress={() => { setInviteError(null); setInviteOpen(false); }} />
            <Button
              label="Add Staff"
              className="flex-1"
              loading={addMember.isPending}
              disabled={staffName.trim().length < 2 || !isPhoneValid}
              onPress={() => void handleInvite()}
            />
          </View>
        </View>
      </KeyboardSheet>

      {/* Post-Add WhatsApp Download & Login Invite Modal */}
      <Modal
        visible={Boolean(invitedMember)}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setInvitedMember(null)}>
        <View
          className="flex-1 items-center justify-center p-5"
          style={{ backgroundColor: isDark ? 'rgba(0,0,0,0.78)' : 'rgba(0,0,0,0.55)' }}>
          <View
            style={{ backgroundColor: colors.card }}
            className={cn(
              'w-full max-w-sm items-center gap-3 rounded-3xl p-6',
              isDark && 'border border-border/70'
            )}>
            <View className="h-14 w-14 items-center justify-center rounded-full bg-emerald-soft">
              <Ionicons name="checkmark-circle" size={32} color={colors.primary} />
            </View>

            <Text size="s1" className="text-center font-bold text-foreground">
              {invitedMember?.user_name} Added!
            </Text>
            <Text size="p2" variant="muted" className="text-center">
              Send the {BRAND_CONFIG.name} download link on WhatsApp so they can log in directly with{' '}
              <Text size="p2" className="font-bold text-foreground" style={{ fontVariant: ['tabular-nums'] }}>
                {invitedMember?.user_phone}
              </Text>
              .
            </Text>

            <Pressable
              onPress={() => {
                if (invitedMember) void handleSendWhatsApp(invitedMember);
              }}
              className="mt-2 min-h-13 w-full flex-row items-center justify-center gap-2 rounded-full bg-primary px-5 active:opacity-85">
              <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
              <Text size="p2" className="font-bold text-white">
                {t('team.sendWhatsApp')}
              </Text>
            </Pressable>

            <View className="w-full flex-row gap-2.5 pt-1">
              <Button variant="outline" label="Share Link" className="flex-1" onPress={() => { if (invitedMember) void handleShareInvite(invitedMember); }} />
              <Button variant="secondary" label="Done" className="flex-1" onPress={() => setInvitedMember(null)} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Staff Permissions Modal */}
      <Modal
        visible={Boolean(editingMember)}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setEditingMember(null)}>
        <View
          className="flex-1 items-center justify-center p-5"
          style={{ backgroundColor: isDark ? 'rgba(0,0,0,0.78)' : 'rgba(0,0,0,0.55)' }}>
          <View
            style={{ backgroundColor: colors.card }}
            className={cn(
              'w-full max-w-sm gap-4 rounded-3xl p-5',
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
              <Button variant="danger" label="Remove" className="flex-1" loading={removeMember.isPending} onPress={() => void handleRemove()} />
              <Button label="Save Changes" className="flex-1" loading={updateMember.isPending} onPress={() => void handleSaveEdit()} />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};
