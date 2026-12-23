import React, { useMemo } from 'react';
import { View } from 'react-native';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Text } from '@/components/ui/atoms/Text';
import { AppContainer } from '@/components/ui/templates/AppContainer';
import { useContactStore } from '@/core/store/contact.store';
import { GroupMember, BalanceDetail } from '../../types';
import { SettingsListRow, SettingsSectionHeader } from '../common/SettingsListRow';
import { MemberListItem } from './MemberListItem';

interface GroupMembersTabProps {
  members: GroupMember[];
  onAddMembersPress: () => void;
  isAdmin?: boolean;
  myId?: string;
  balances?: BalanceDetail[];
  onRemoveMemberPress?: (member: GroupMember) => void;
  onLeaveGroupPress?: () => void;
}

/**
 * Full-bleed Members tab aligned with the Transaction Feed / Manage visual language:
 * grouped `bg-muted/75` section headers, flat `bg-card` rows, and `rounded-sm` icon boxes.
 */
export const GroupMembersTab = ({
  members,
  onAddMembersPress,
  isAdmin = false,
  myId = '',
  balances = [],
  onRemoveMemberPress,
  onLeaveGroupPress,
}: GroupMembersTabProps) => {
  const { contacts } = useContactStore();

  const { activeMembers, formerMembers, isCurrentMember } = useMemo(() => {
    const active: GroupMember[] = [];
    const former: GroupMember[] = [];
    let isCurr = false;
    (members || []).forEach((m) => {
      if (m.is_active === false) {
        former.push(m);
      } else {
        active.push(m);
        if (m.user_id === myId) isCurr = true;
      }
    });
    return { activeMembers: active, formerMembers: former, isCurrentMember: isCurr };
  }, [members, myId]);

  const contactSuffixes = useMemo(() => {
    const set = new Set<string>();
    contacts.forEach((c) => {
      const phone = c.normalizedPhone || c.phone || '';
      const digits = phone.replace(/\D/g, '');
      if (digits.length >= 10) {
        set.add(digits.slice(-10));
      } else if (digits) {
        set.add(digits);
      }
    });
    return set;
  }, [contacts]);

  return (
    <View className="bg-card flex-1">
      {activeMembers.length === 0 && formerMembers.length === 0 ? (
        <AppContainer className="py-8">
          <EmptyState
            title="No Members Found"
            description="There are no members in this group."
            icon="people-outline"
          />
        </AppContainer>
      ) : (
        <>
          {activeMembers.length > 0 && (
            <View>
              <SettingsSectionHeader title={`Members (${activeMembers.length})`} />
              {activeMembers.map((member, index) => (
                <MemberListItem
                  key={member.user_id}
                  member={member}
                  showDivider={index < activeMembers.length - 1}
                  isAdmin={isAdmin}
                  contactSuffixes={contactSuffixes}
                  myId={myId}
                  balances={balances}
                  onRemoveMemberPress={onRemoveMemberPress}
                />
              ))}
            </View>
          )}

          {formerMembers.length > 0 && (
            <View>
              <SettingsSectionHeader title={`Former Members (${formerMembers.length})`} />
              {formerMembers.map((member, index) => (
                <MemberListItem
                  key={member.user_id}
                  member={member}
                  showDivider={index < formerMembers.length - 1}
                  isAdmin={false}
                  contactSuffixes={contactSuffixes}
                  myId={myId}
                  balances={balances}
                />
              ))}
            </View>
          )}
        </>
      )}

      <View>
        <SettingsSectionHeader title="Actions" />
        <SettingsListRow
          label="Add Members"
          subLabel={isAdmin ? 'Invite or add offline friends' : 'Only group admins can add members'}
          icon="person-add-outline"
          tone={isAdmin ? 'primary' : 'neutral'}
          disabled={!isAdmin}
          hideDisabledBadge
          showDivider={isCurrentMember}
          onPress={isAdmin ? onAddMembersPress : undefined}
        />

        {isCurrentMember && (
          <View>
            <SettingsListRow
              label="Leave Group"
              subLabel={
                isAdmin ? 'Group admins cannot leave the group' : 'Settle all balances first'
              }
              icon="log-out-outline"
              tone={isAdmin ? 'neutral' : 'expense'}
              destructive={!isAdmin}
              disabled={isAdmin}
              hideDisabledBadge
              showDivider={false}
              onPress={isAdmin ? undefined : onLeaveGroupPress}
            />
            {isAdmin && (
              <Text size="l2" variant="muted" className="px-4 pb-3">
                Transfer ownership or delete the group from Group Settings instead.
              </Text>
            )}
          </View>
        )}
      </View>
    </View>
  );
};
