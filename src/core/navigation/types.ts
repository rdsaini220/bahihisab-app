/**
 * Enterprise Production Navigation & Route Types (BahiHisab POS)
 */

// 🏷️ Domain Type Aliases
export type ShopId = string;
export type ProductId = string;
export type InvoiceId = string;
export type PurchaseId = string;
export type WasteLogId = string;
export type UserId = string;

// 🔀 Strict Search Param Union Types
export type BusinessTypeUnion =
  | 'kirana'
  | 'garments'
  | 'autoparts'
  | 'mechanic'
  | 'general';
export type ShopRoleUnion = 'owner' | 'manager' | 'cashier' | 'stock_keeper' | 'accountant';
export type InvoiceTemplateUnion = 'bahikhata' | '58mm' | '80mm' | 'a4' | 'minimal';

export interface RouteMetadata {
  requiresAuth: boolean;
  analyticsName: string;
  title?: string;
}

export type RootStackParamList = {
  Login: undefined;
  ShopSetup: undefined;
  Home: undefined;
  Checkout: { invoiceId?: InvoiceId };
  Settings: undefined;
};
