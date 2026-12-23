/**
 * Enterprise Production Navigation & Route Types
 */

// 🏷️ Domain Type Aliases
export type GroupId = string;
export type TransactionId = string;
export type UserId = string;
export type CategoryId = string;

// 🔀 Strict Search Param Union Types
export type GroupTypeUnion = 'SHARED' | 'FRIEND';
export type ContactModeUnion = 'addFriend' | 'selectMembers' | 'aiContext' | string;

export interface RouteMetadata {
  requiresAuth: boolean;
  analyticsName: string;
  title?: string;
}

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Dashboard: undefined;
  TransactionDetails: { transactionId: TransactionId };
  Profile: undefined;
};
