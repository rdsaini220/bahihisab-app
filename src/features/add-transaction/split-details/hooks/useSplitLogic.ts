import { useMemo, useState } from 'react';
import { useGroupDetailsQuery } from '@/features/group-details/hooks/useGroupDetails';

import { SelectedContextType, PaidByItem, SplitDetailItem, PaidMethod, SplitMethod, SplitParticipant } from '../../types';
import { GroupMember, GroupItem } from '@/features/groups/types';
import { enrichFriendItem } from '@/features/friends/utils/friendHelper';
import { useAuthStore } from '@/core/store/auth.store';

export interface UseSplitLogicProps {
  transactionType: string;
  amount: number;
  selectedContext: SelectedContextType | null;
  currentUserId: string;
  paidBy: PaidByItem[];
  setPaidBy: (paidBy: PaidByItem[]) => void;
  paidMethod: PaidMethod;
  setPaidMethod: (method: PaidMethod) => void;
  splitDetails: SplitDetailItem[];
  setSplitDetails: (split: SplitDetailItem[]) => void;
  splitMethod: SplitMethod;
  setSplitMethod: (method: SplitMethod) => void;
}

export const useSplitLogic = ({
  transactionType,
  amount,
  selectedContext,
  currentUserId,
  paidBy,
  setPaidBy,
  paidMethod,
  setPaidMethod,
  splitDetails,
  setSplitDetails,
  splitMethod,
  setSplitMethod,
}: UseSplitLogicProps) => {
  const [activeTab, setActiveTab] = useState<'PAID_BY' | 'SPLIT'>('PAID_BY');

  const contextGroupId = useMemo(() => {
    if (!selectedContext) return '';
    if ('friend_group_id' in selectedContext && selectedContext.friend_group_id) {
      return selectedContext.friend_group_id;
    }
    return selectedContext.id;
  }, [selectedContext]);

  const { data: groupDetails, isLoading: isGroupLoading } = useGroupDetailsQuery(contextGroupId);

  const participants = useMemo<SplitParticipant[]>(() => {
    if (!selectedContext) return [];
    if ('friend_group_id' in selectedContext && selectedContext.friend_group_id) {
      const friendName = ('display_title' in selectedContext && selectedContext.display_title)
        ? selectedContext.display_title
        : selectedContext.name;
      return [
        { id: currentUserId, user_id: currentUserId, name: 'You', avatar: null },
        { id: selectedContext.id, user_id: selectedContext.id, name: friendName, avatar: selectedContext.avatar }
      ];
    }
    if ('group_type' in selectedContext) {
      if (selectedContext.group_type === 'FRIEND') {
        const otherMember = groupDetails?.members?.find((m: GroupMember) => String(m.user_id) !== currentUserId)
          || (selectedContext as GroupItem).members?.find((m: GroupMember) => String(m.user_id) !== currentUserId);
        const enriched = enrichFriendItem((groupDetails || selectedContext) as GroupItem, currentUserId);
        const friendName = otherMember?.name || (groupDetails as any)?.display_title || enriched.name || selectedContext.name;
        const friendAvatar = otherMember?.avatar || enriched.avatar || selectedContext.avatar;
        const friendId = String(otherMember?.user_id || enriched.friendId || selectedContext.id);
        return [
          { id: currentUserId, user_id: currentUserId, name: 'You' },
          { id: friendId, user_id: friendId, name: friendName, avatar: friendAvatar }
        ];
      }
      if (groupDetails?.members && groupDetails.members.length > 0) {
        return groupDetails.members.map((m: GroupMember) => ({
          id: String(m.user_id),
          user_id: String(m.user_id),
          name: String(m.user_id) === currentUserId ? 'You' : (m.name || 'Unknown'),
          avatar: m.avatar,
        }));
      }
      return [
        { id: currentUserId, user_id: currentUserId, name: 'You' },
        ...((selectedContext as GroupItem).members?.filter((m: GroupMember) => String(m.user_id) !== currentUserId).map((m: GroupMember) => ({
          id: String(m.user_id),
          user_id: String(m.user_id),
          name: m.name || 'Unknown',
          avatar: m.avatar,
        })) || [])
      ];
    } else {
      const friendName = ('display_title' in selectedContext && selectedContext.display_title)
        ? selectedContext.display_title
        : selectedContext.name;
      return [
        { id: currentUserId, user_id: currentUserId, name: 'You', avatar: null },
        { id: selectedContext.id, user_id: selectedContext.id, name: friendName, avatar: selectedContext.avatar }
      ];
    }
  }, [selectedContext, groupDetails, currentUserId]);

  const isSingleMember = participants.length <= 1;
  const isFriendGroup = Boolean(
    selectedContext && (
      ('friend_group_id' in selectedContext && !!selectedContext.friend_group_id) ||
      !('group_type' in selectedContext) ||
      selectedContext.group_type === 'FRIEND'
    )
  );
  const useTabs = participants.length > 5;

  const handlePaidMethodChange = (method: 'FULL' | 'EQUAL' | 'EXACT' | 'PERCENTAGE') => {
    setPaidMethod(method);
    if (method === 'FULL') {
      if (paidBy.length > 0) {
        setPaidBy([{ user_id: paidBy[0].user_id || paidBy[0].id, amount }]);
      } else {
        setPaidBy([{ user_id: currentUserId, amount }]);
      }
      return;
    }

    let updated = [...paidBy];
    if (method === 'EQUAL') {
      const share = updated.length > 0 ? amount / updated.length : amount;
      updated = updated.map(p => ({ ...p, amount: share, percentage: null }));
    } else if (method === 'EXACT') {
      updated = updated.map(p => ({ ...p, percentage: null }));
    } else if (method === 'PERCENTAGE') {
      updated = updated.map(p => ({ ...p, percentage: p.percentage || (100 / updated.length) }));
    }
    setPaidBy(updated);
  };

  const handleTogglePayer = (userId: string) => {
    if (transactionType === 'SETTLEMENT') {
      if (splitDetails.some(s => String(s.user_id || s.id) === String(userId))) {
        const other = participants.find(p => String(p.user_id || p.id) !== String(userId));
        if (other) {
          setSplitDetails([{ user_id: other.user_id || other.id, owed_amount: amount, split_method: 'EQUAL' }]);
        }
      }
      setPaidBy([{ user_id: userId, amount }]);
      setPaidMethod('FULL');
      return;
    }

    if (paidMethod === 'FULL') {
      setPaidBy([{ user_id: userId, amount }]);
      return;
    }

    const isSelected = paidBy.some(p => String(p.user_id || p.id) === String(userId));
    let nextPayers;
    if (isSelected) {
      if (paidBy.length > 1) {
        nextPayers = paidBy.filter(p => String(p.user_id || p.id) !== String(userId));
      } else return;
    } else {
      nextPayers = [...paidBy, { user_id: userId, amount: 0 }];
    }

    if (paidMethod === 'EQUAL') {
      const share = nextPayers.length > 0 ? amount / nextPayers.length : amount;
      nextPayers = nextPayers.map(p => ({ ...p, amount: share }));
    }
    setPaidBy(nextPayers);
  };

  const handleSelectAllPayers = () => {
    if (paidBy.length === participants.length) {
      const mePayer = participants.filter((p: SplitParticipant) => String(p.user_id || p.id) === String(currentUserId)).map((p: SplitParticipant) => ({ user_id: p.user_id || p.id, amount: amount }));
      setPaidBy(mePayer.length > 0 ? mePayer : [{ user_id: participants[0].user_id || participants[0].id, amount: amount }]);
    } else {
      const nextPayers = participants.map((p: SplitParticipant) => ({ user_id: p.user_id || p.id, amount: amount / participants.length }));
      setPaidBy(nextPayers);
    }
  };

  const handleMethodChange = (method: 'EQUAL' | 'EXACT' | 'PERCENTAGE') => {
    setSplitMethod(method);
    let updated = [...splitDetails];
    if (method === 'EQUAL') {
      const share = updated.length > 0 ? amount / updated.length : amount;
      updated = updated.map(s => ({ ...s, owed_amount: share, percentage: null, split_method: method }));
    } else if (method === 'EXACT') {
      updated = updated.map(s => ({ ...s, percentage: null, split_method: method }));
    } else if (method === 'PERCENTAGE') {
      updated = updated.map(s => ({ ...s, percentage: s.percentage || (100 / updated.length), split_method: method }));
    }
    setSplitDetails(updated);
  };

  const handleToggleParticipant = (userId: string) => {
    if (transactionType === 'SETTLEMENT') {
      if (paidBy.some(p => String(p.user_id || p.id) === String(userId))) {
        const other = participants.find(p => String(p.user_id || p.id) !== String(userId));
        if (other) {
          setPaidBy([{ user_id: other.user_id || other.id, amount }]);
        }
      }
      setSplitDetails([{ user_id: userId, owed_amount: amount, split_method: 'EQUAL' }]);
      return;
    }

    const isSelected = splitDetails.some(s => String(s.user_id || s.id) === String(userId));
    let nextSplits;
    if (isSelected) {
      if (splitDetails.length > 1) {
        nextSplits = splitDetails.filter(s => String(s.user_id || s.id) !== String(userId));
      } else return;
    } else {
      nextSplits = [...splitDetails, { user_id: userId, owed_amount: 0, split_method: splitMethod }];
    }

    if (splitMethod === 'EQUAL') {
      const share = nextSplits.length > 0 ? amount / nextSplits.length : amount;
      nextSplits = nextSplits.map(s => ({ ...s, owed_amount: share }));
    }
    setSplitDetails(nextSplits);
  };

  const handleSelectAll = () => {
    if (splitDetails.length === participants.length) {
      const meSplit = participants.filter((p: SplitParticipant) => String(p.user_id || p.id) === String(currentUserId)).map((p: SplitParticipant) => ({ user_id: p.user_id || p.id, owed_amount: amount, split_method: splitMethod }));
      setSplitDetails(meSplit.length > 0 ? meSplit : [{ user_id: participants[0].user_id || participants[0].id, owed_amount: amount, split_method: splitMethod }]);
    } else {
      const nextSplits = participants.map((p: SplitParticipant) => ({ user_id: p.user_id || p.id, owed_amount: amount / participants.length, split_method: splitMethod }));
      setSplitDetails(nextSplits);
    }
  };

  const totalSplit = splitDetails.reduce((sum: number, s: SplitDetailItem) => sum + (s.owed_amount || 0), 0);
  const remaining = amount - totalSplit;

  const totalPaid = paidBy.reduce((sum: number, p: PaidByItem) => sum + (p.amount || 0), 0);
  const remainingPaid = amount - totalPaid;

  return {
    activeTab,
    setActiveTab,
    participants,
    isGroupLoading,
    isSingleMember,
    isFriendGroup,
    useTabs,
    totalSplit,
    remaining,
    totalPaid,
    remainingPaid,
    handlers: {
      handlePaidMethodChange,
      handleTogglePayer,
      handleSelectAllPayers,
      handleMethodChange,
      handleToggleParticipant,
      handleSelectAll
    }
  };
};
