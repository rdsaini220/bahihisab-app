import type { Ionicons } from '@expo/vector-icons';
import { useShopStore } from '@/core/store/shop.store';
import type { BusinessType } from '@/types/pos';

export interface VerticalCustomField {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'number' | 'date';
  forItemType?: 'product' | 'service' | 'both';
}

export interface VerticalConfig {
  key: BusinessType;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  stockTabTitle: string;
  addItemCta: string;
  billTitle: string;
  defaultUnits: readonly string[];
  supportsLooseItems: boolean;
  supportsExpiry: boolean;
  supportsServices: boolean;
  supportsVehicleDetails: boolean;
  customFields: readonly VerticalCustomField[];
}

export const VERTICAL_LIST: readonly VerticalConfig[] = [
  {
    key: 'kirana',
    label: 'Kirana / Grocery',
    shortLabel: 'Kirana',
    subtitle: 'Loose items (kg/g/ltr), expiry alerts & fast scan billing',
    icon: 'basket-outline',
    stockTabTitle: 'Stock',
    addItemCta: 'Add Item',
    billTitle: 'Cash Memo',
    defaultUnits: ['pcs', 'kg', 'g', 'ltr', 'ml', 'pack'],
    supportsLooseItems: true,
    supportsExpiry: true,
    supportsServices: false,
    supportsVehicleDetails: false,
    customFields: [
      { key: 'expiry_date', label: 'Expiry Date (Optional)', placeholder: 'YYYY-MM-DD', type: 'date', forItemType: 'product' },
      { key: 'batch_number', label: 'Batch No. (Optional)', placeholder: 'e.g. B-104', type: 'text', forItemType: 'product' },
    ],
  },
  {
    key: 'garments',
    label: 'Garments / Apparel',
    shortLabel: 'Garments',
    subtitle: 'Size, color, fabric attributes & barcode tag billing',
    icon: 'shirt-outline',
    stockTabTitle: 'Stock',
    addItemCta: 'Add Garment',
    billTitle: 'Cash Memo',
    defaultUnits: ['pcs', 'pair', 'set', 'meter'],
    supportsLooseItems: false,
    supportsExpiry: false,
    supportsServices: false,
    supportsVehicleDetails: false,
    customFields: [
      { key: 'size', label: 'Size', placeholder: 'e.g. M / L / XL / 32', type: 'text', forItemType: 'product' },
      { key: 'color', label: 'Color', placeholder: 'e.g. Navy Blue / Black', type: 'text', forItemType: 'product' },
      { key: 'fabric', label: 'Fabric / Material', placeholder: 'e.g. Cotton / Denim', type: 'text', forItemType: 'product' },
      { key: 'brand', label: 'Brand', placeholder: 'e.g. Raymond / Levi’s', type: 'text', forItemType: 'product' },
    ],
  },
  {
    key: 'autoparts',
    label: 'Auto Parts',
    shortLabel: 'Auto Parts',
    subtitle: 'OEM part no., compatible vehicle, rack no. & vehicle bills',
    icon: 'cog-outline',
    stockTabTitle: 'Parts',
    addItemCta: 'Add Part',
    billTitle: 'Parts Bill',
    defaultUnits: ['pcs', 'set', 'box', 'pair', 'ltr'],
    supportsLooseItems: false,
    supportsExpiry: false,
    supportsServices: true,
    supportsVehicleDetails: true,
    customFields: [
      { key: 'oem_part_no', label: 'Part / OEM No.', placeholder: 'e.g. 15410-KPN-901', type: 'text', forItemType: 'product' },
      { key: 'compatible_vehicle', label: 'Compatible Vehicle', placeholder: 'e.g. Splendor / Tata Bus', type: 'text', forItemType: 'both' },
      { key: 'brand', label: 'Brand', placeholder: 'e.g. Bosch / Minda / Hero', type: 'text', forItemType: 'product' },
      { key: 'rack_no', label: 'Rack / Shelf No.', placeholder: 'e.g. Rack B-4', type: 'text', forItemType: 'product' },
    ],
  },
  {
    key: 'mechanic',
    label: 'Mechanic / Service',
    shortLabel: 'Mechanic',
    subtitle: 'Labor/service + spare parts on one bill & vehicle/driver info',
    icon: 'build-outline',
    stockTabTitle: 'Parts & Jobs',
    addItemCta: 'Part / Service',
    billTitle: 'Job Card / Bill',
    defaultUnits: ['job', 'service', 'pcs', 'ltr', 'set'],
    supportsLooseItems: false,
    supportsExpiry: false,
    supportsServices: true,
    supportsVehicleDetails: true,
    customFields: [
      { key: 'compatible_vehicle', label: 'Vehicle Type / Model', placeholder: 'e.g. Bike / Car / Bus', type: 'text', forItemType: 'both' },
      { key: 'oem_part_no', label: 'Part / OEM No.', placeholder: 'e.g. Oil Filter #44', type: 'text', forItemType: 'product' },
      { key: 'rack_no', label: 'Rack / Shelf No.', placeholder: 'e.g. Shelf A-2', type: 'text', forItemType: 'product' },
      { key: 'duration_mins', label: 'Service Time (mins)', placeholder: 'e.g. 45', type: 'number', forItemType: 'service' },
    ],
  },
  {
    key: 'general',
    label: 'General / Hardware',
    shortLabel: 'General',
    subtitle: 'Flexible units (pcs/box/meter), barcode scan & wholesale rates',
    icon: 'storefront-outline',
    stockTabTitle: 'Stock',
    addItemCta: 'Add Item',
    billTitle: 'Cash Memo',
    defaultUnits: ['pcs', 'pack', 'box', 'meter', 'kg'],
    supportsLooseItems: true,
    supportsExpiry: true,
    supportsServices: true,
    supportsVehicleDetails: false,
    customFields: [
      { key: 'brand', label: 'Brand (Optional)', placeholder: 'e.g. Anchor / Asian Paints', type: 'text', forItemType: 'product' },
      { key: 'rack_no', label: 'Rack / Shelf No.', placeholder: 'e.g. A-2', type: 'text', forItemType: 'product' },
    ],
  },
];

export function getVerticalConfig(businessType?: string | null): VerticalConfig {
  const key = (businessType || 'general').toLowerCase();
  return VERTICAL_LIST.find((v) => v.key === key) ?? VERTICAL_LIST[VERTICAL_LIST.length - 1];
}

export function useVerticalConfig(): VerticalConfig {
  const businessType = useShopStore((s) => s.activeShop?.business_type);
  return getVerticalConfig(businessType);
}
