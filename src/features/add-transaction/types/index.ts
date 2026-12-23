import { GroupItem, MyGroupItem } from '@/features/groups/types';

export type SplitMethod = 'EQUAL' | 'EXACT' | 'PERCENTAGE';
export type PaidMethod = 'FULL' | 'EQUAL' | 'EXACT' | 'PERCENTAGE';

export interface SelectedFriendContext {
  id: string;
  name: string;
  phone: string;
  avatar?: string;
  friend_group_id?: string;
  group_type?: 'FRIEND';
  display_title?: string | null;
  display_subtitle?: string | null;
}

export type SelectedContextType = GroupItem | MyGroupItem | SelectedFriendContext;

export interface PaidByItem {
  user_id?: string;
  id?: string;
  name?: string;
  amount: number;
  percentage?: number | null;
}

export interface SplitDetailItem {
  user_id?: string;
  id?: string;
  name?: string;
  owed_amount: number;
  split_method: SplitMethod;
  percentage?: number | null;
}

export interface SplitParticipant {
  id?: string;
  user_id?: string;
  name: string | null;
  avatar?: string | { url: string } | null;
}
