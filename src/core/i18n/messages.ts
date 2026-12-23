/**
 * Centralized English & Hinglish strings for BahiHisab Mobile POS.
 */
export type AppLocale = 'en' | 'hi';

export const MESSAGES = {
  en: {
    tabs: {
      home: 'Home',
      stock: 'Stock',
      scan: 'Scan',
      reports: 'Reports',
      settings: 'Settings',
    },
    home: {
      todaysSales: "Today's Sales",
      scanAndBill: 'Scan & Create Bill',
      quickActions: 'Quick Actions',
      recentBills: 'Recent Bills',
      viewAll: 'View All',
      offlineBadge: 'Offline Mode',
      syncedBadge: 'Synced',
    },
    billing: {
      currentBill: 'Current Bill',
      quickAdd: 'Quick Add',
      generateBill: 'Generate Bill',
      markPaidNewBill: 'Mark Paid & New Bill',
      payViaUpi: 'Pay via UPI',
      smartInvoiceQr: 'Smart Invoice QR',
      shareWhatsApp: 'Share WhatsApp',
      printBill: 'Print Bill',
    },
    stock: {
      addProduct: 'Add Product',
      lowStock: 'Low Stock',
      expiringSoon: 'Expiring Soon',
      outOfStock: 'Out of Stock',
      wasteDamage: 'Waste / Damage',
    },
    auth: {
      trustBadge: 'Safe & Secure • Works Offline',
      sendOtp: 'Send OTP',
      verifyOtp: 'Verify OTP',
      startUsing: 'Start Using BahiHisab',
    },
  },
  hi: {
    tabs: {
      home: 'Home',
      stock: 'Stock',
      scan: 'Scan',
      reports: 'Hisab',
      settings: 'Settings',
    },
    home: {
      todaysSales: 'Aaj ki Bikri',
      scanAndBill: 'Scan karke Bill Banayein',
      quickActions: 'Quick Actions',
      recentBills: 'Haal ke Bills',
      viewAll: 'Sab Dekhein',
      offlineBadge: 'Offline Mode',
      syncedBadge: 'Sync Ho Gaya',
    },
    billing: {
      currentBill: 'Abhi ka Bill',
      quickAdd: 'Loose / Quick Add',
      generateBill: 'Bill Banayein',
      markPaidNewBill: 'Paid Mark & Naya Bill',
      payViaUpi: 'UPI se Pay Karein',
      smartInvoiceQr: 'Smart Invoice QR',
      shareWhatsApp: 'WhatsApp Share',
      printBill: 'Bill Print',
    },
    stock: {
      addProduct: 'Naya Product',
      lowStock: 'Kam Stock',
      expiringSoon: 'Jald Expire',
      outOfStock: 'Khatam Stock',
      wasteDamage: 'Waste / Nuksaan',
    },
    auth: {
      trustBadge: 'Surakshit • Offline bhi Chalta Hai',
      sendOtp: 'OTP Bhejein',
      verifyOtp: 'OTP Verify Karein',
      startUsing: 'BahiHisab Shuru Karein',
    },
  },
} as const;

export function getMessages(locale: AppLocale = 'en') {
  return MESSAGES[locale] ?? MESSAGES.en;
}
