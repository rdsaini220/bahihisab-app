

export interface FriendItem {
  id: string;
  name: string;
  phone: string;
  avatar: {
    id: string;
    is_public: boolean;
    url: string;
    mime_type: string;
  } | null;
  friend_group_id: string;
}

export type FriendsResponse = FriendItem[];
