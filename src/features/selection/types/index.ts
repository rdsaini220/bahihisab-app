import { AppContact } from '@/core/store/contact.store';
import { GroupItem, MyGroupItem } from '@/features/groups/types';

export type SelectionMode = 'groupMembers' | 'addFriend' | 'transactionMembers' | 'aiContext';

export interface SelectionScreenParams {
  mode?: SelectionMode;
  limit?: string; // limit is passed as string from router params
  showGroups?: string; // 'true' | 'false'
  showFriends?: string; // 'true' | 'false'
  showContacts?: string; // 'true' | 'false'
  showVirtualUserOption?: string; // 'true' | 'false'
}

export type UnifiedSelectionItem =
  | { type: 'header'; title: string }
  | { type: 'group'; data: GroupItem | MyGroupItem; section?: string }
  | { type: 'friend'; data: AppContact & { friend_group_id?: string }; section?: string }
  | { type: 'contact'; data: AppContact; section?: string };
