import { create } from 'zustand';
import type { CartItem, PaymentMode, Product, VehicleInfo } from '@/types/pos';
import {
  calculateInvoiceSummary,
  type InvoiceSummaryResult,
} from '@/utils/money';

interface CartStoreState {
  items: CartItem[];
  billDiscountAmount: string;
  roundToRupee: boolean;
  paymentMode: PaymentMode;
  priceTier: 'retail' | 'wholesale';
  customerName: string;
  customerPhone: string;
  vehicleInfo: VehicleInfo | null;

  addProduct: (product: Product, qty?: number) => void;
  addQuickItem: (item: {
    name: string;
    unitPrice: string;
    qty: number;
    unit?: string;
    taxRate?: string;
  }) => void;
  incrementQty: (key: string, step?: number) => void;
  decrementQty: (key: string, step?: number) => void;
  setQty: (key: string, qty: number) => void;
  setItemDiscount: (key: string, discountAmount: string) => void;
  removeItem: (key: string) => void;
  setBillDiscount: (amount: string) => void;
  setRoundToRupee: (enabled: boolean) => void;
  setPaymentMode: (mode: PaymentMode) => void;
  setPriceTier: (tier: 'retail' | 'wholesale') => void;
  setCustomer: (name: string, phone: string) => void;
  setVehicleInfo: (info: VehicleInfo | null) => void;
  getSummary: () => InvoiceSummaryResult;
  getItemCount: () => number;
  clearCart: () => void;
}

export const useCartStore = create<CartStoreState>((set, get) => ({
  items: [],
  billDiscountAmount: '0.00',
  roundToRupee: false,
  paymentMode: 'upi',
  priceTier: 'retail',
  customerName: '',
  customerPhone: '',
  vehicleInfo: null,

  addProduct: (product, qty = 1) => {
    const key = `prod:${product.id}`;
    set((state) => {
      const existing = state.items.find((it) => it.key === key);
      if (existing) {
        return {
          items: state.items.map((it) =>
            it.key === key ? { ...it, qty: Number((it.qty + qty).toFixed(3)) } : it
          ),
        };
      }
      return {
        items: [
          ...state.items,
          {
            key,
            productId: product.id,
            name: product.name,
            barcode: product.barcode,
            unit: product.unit,
            qty,
            unitPrice:
              state.priceTier === 'wholesale' && product.wholesale_price
                ? product.wholesale_price
                : product.selling_price,
            retailPrice: product.selling_price,
            wholesalePrice: product.wholesale_price ?? null,
            taxRate: product.tax_rate,
            discountAmount: '0.00',
            inclusiveTax: false,
          },
        ],
      };
    });
  },

  addQuickItem: ({ name, unitPrice, qty, unit = 'pcs', taxRate = '0.00' }) => {
    const key = `quick:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      items: [
        ...state.items,
        {
          key,
          productId: null,
          name: name.trim() || 'Quick Item',
          unit,
          qty,
          unitPrice,
          taxRate,
          discountAmount: '0.00',
          inclusiveTax: false,
        },
      ],
    }));
  },

  incrementQty: (key, step = 1) => {
    set((state) => ({
      items: state.items.map((it) =>
        it.key === key ? { ...it, qty: Number((it.qty + step).toFixed(3)) } : it
      ),
    }));
  },

  decrementQty: (key, step = 1) => {
    set((state) => ({
      items: state.items
        .map((it) =>
          it.key === key ? { ...it, qty: Number((it.qty - step).toFixed(3)) } : it
        )
        .filter((it) => it.qty > 0),
    }));
  },

  setQty: (key, qty) => {
    if (qty <= 0) {
      get().removeItem(key);
      return;
    }
    set((state) => ({
      items: state.items.map((it) =>
        it.key === key ? { ...it, qty: Number(qty.toFixed(3)) } : it
      ),
    }));
  },

  setItemDiscount: (key, discountAmount) => {
    set((state) => ({
      items: state.items.map((it) =>
        it.key === key ? { ...it, discountAmount } : it
      ),
    }));
  },

  removeItem: (key) => {
    set((state) => ({ items: state.items.filter((it) => it.key !== key) }));
  },

  setBillDiscount: (amount) => set({ billDiscountAmount: amount }),

  setRoundToRupee: (enabled) => set({ roundToRupee: enabled }),

  setPaymentMode: (mode) => set({ paymentMode: mode }),

  setPriceTier: (tier) =>
    set((state) => ({
      priceTier: tier,
      items: state.items.map((it) => {
        if (!it.retailPrice) return it;
        const nextPrice =
          tier === 'wholesale' && it.wholesalePrice ? it.wholesalePrice : it.retailPrice;
        return { ...it, unitPrice: nextPrice };
      }),
    })),

  setCustomer: (customerName, customerPhone) => set({ customerName, customerPhone }),

  setVehicleInfo: (vehicleInfo) => set({ vehicleInfo }),

  getSummary: () => {
    const { items, billDiscountAmount, roundToRupee } = get();
    return calculateInvoiceSummary(
      items.map((it) => ({
        qty: it.qty,
        unitPrice: it.unitPrice,
        discountAmount: it.discountAmount,
        taxRate: it.taxRate,
        inclusiveTax: it.inclusiveTax,
      })),
      { billDiscountAmount, roundToRupee }
    );
  },

  getItemCount: () => get().items.length,

  clearCart: () => {
    set({
      items: [],
      billDiscountAmount: '0.00',
      roundToRupee: false,
      paymentMode: 'upi',
      priceTier: 'retail',
      customerName: '',
      customerPhone: '',
      vehicleInfo: null,
    });
  },
}));
