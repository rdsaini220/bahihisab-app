# BahiHisab — Full End-to-End Mobile App UI Prompt (Stitch AI)

## Role & App Overview
Design a complete, end-to-end mobile app UI (9:16 portrait) for **BahiHisab** — a super-simple Scan & Bill mobile POS app for Indian small shops (kirana, medical, garments, hardware, general stores). The interface must feel effortless for non-technical shopkeepers: large touch targets, clear icons, high-contrast numbers, and minimal clutter.

---

## Global Design System (Apply to EVERY Screen)
- **Theme:** Clean, minimal, Groww-inspired light-mode UI.
- **Primary Background:** `#FFFFFF` (Pure White)
- **Surface / Cards:** `#F8FAFC` with subtle `#E2E8F0` borders
- **Primary Brand Color:** `#023325` (Dark Green)
- **Accent Color:** `#00af66` (Emerald Green)
- **Highlight / Primary Action:** `#A3E635` (Neon Green — always pair with `#023325` dark green text/icons for contrast)
- **Primary Text:** `#121212`
- **Secondary Text:** `#64748B`
- **Typography:** `Inter` font family. Use bold tabular numbers for prices, totals, and bill counts.
- **Corner Radius:** `12px–16px` for cards and buttons; pill shape for chips and badges.
- **Consistency Rule:** Keep the exact same color palette, typography, card style, spacing, and bottom navigation bar across all 9 screens.

---

## Screens to Generate (9 Screens)

### 1. Login & OTP Verification
- **Top:** Minimal geometric logo combining a green receipt/pen with QR corner brackets. Brand name **BahiHisab** in bold `#023325`, subtitle `"Fast Scan & Bill for Your Shop"`.
- **Center:** Clean card with Indian flag (`+91`) and a large `"Enter Mobile Number"` input field.
- **Bottom:** Full-width rounded CTA button in `#023325` with white text `"Send OTP"`. Small trust text below: `"Safe & Secure • Free to start"`.

### 2. 1-Minute Shop Setup (Onboarding)
- **Top:** Progress bar (`100%` filled in `#00af66`) and heading `"Setup Your Shop"`.
- **Form Fields (spacious, icon-led):**
  1. `"Shop Name"` input (placeholder: `Sharma Kirana Store`)
  2. `"Shop Category"` chip selector (`Kirana`, `Medical`, `Garments`, `Hardware`, `General`)
  3. `"UPI ID for Payment QR (Optional)"` input with helper note `"Customers scan & pay directly to your bank"`
- **Bottom:** Full-width primary button `"Start Billing"` in `#023325` with a `#A3E635` right arrow icon.

### 3. Home Dashboard (Main Screen)
- **Header:** Shop name `"Sharma Kirana Store"` on left; notification bell and profile icon on right.
- **Hero Summary Card (`#023325` dark green background, white text, `#A3E635` accents):**
  - Title: `"Today's Sales"`
  - Large bold value: `"₹12,450"`
  - Sub-stats row: `"Bills: 42"` | `"Cash: ₹4,200"` | `"UPI: ₹8,250"`
- **Primary Action Button:** Large, unmistakable rounded button in `#A3E635` with bold `#023325` text & QR scan icon: `"Scan & Create Bill"`.
- **Quick Actions Grid (2×2 clean cards):** `"Quick Add Item"`, `"Products & Stock"`, `"Daily Hisab"`, `"Share QR Poster"`.
- **Recent Bills List:** 3 compact rows showing `Bill #1042`, `₹340`, green `UPI Paid` badge (`#00af66`), and `"2 mins ago"`.
- **Bottom Navigation Bar:** `Home` (active), `Products`, large center `Scan` FAB (`#023325`), `Hisab`, `Settings`.

### 4. Fast Camera Barcode/QR Scanner & Live Cart
- **Top 55% (Scanner Area):** Live camera viewfinder with dark translucent overlay, rounded scanning frame with `#A3E635` neon green corner brackets, flashlight toggle & manual barcode icon at top right. Floating confirmation toast at bottom of viewfinder: `"✓ Scanned: Fortune Oil 1L (+1)"`.
- **Bottom 45% (White Rounded Bottom Sheet):**
  - Header: `"Current Bill (3 Items)"` and `"+ Quick Add"` chip in `#00af66`.
  - Compact item rows with minus/plus quantity steppers and prices:
    - `Parle-G 100g` — `₹10`
    - `Fortune Oil 1L` — `₹145`
    - `Tata Salt 1kg` — `₹28`
  - Sticky footer bar: Bold total `"₹183"` on left, `"Generate Bill"` button in `#023325` on right.

### 5. Quick Add Item Modal (Loose / No-Barcode Items)
- **Layout:** Clean white bottom-sheet modal overlaid on the billing screen.
- **Header:** `"Quick Add Item"` with close (`X`) icon.
- **Top:** Search bar + 4 popular loose-item chips (`Sugar`, `Dal`, `Rice`, `Loose Item`).
- **Inputs:** Large numeric price input `"₹ Price"`, optional `"Item Name"` input, and quick quantity pills (`1`, `2`, `5`, `0.5 kg`, `1 kg`).
- **Bottom:** Full-width button `"Add to Bill"` in `#023325` with white text.

### 6. Checkout & Dynamic UPI QR Screen
- **Top Banner:** Soft `#00af66` tinted success strip with checkmark icon, `"Bill #1043 Ready"`, and large bold total `"₹183"`.
- **Center Card:** Crisp white card featuring a centered high-contrast dynamic UPI QR code, label `"Scan to pay via GPay / PhonePe / Paytm"`, and shop UPI ID below.
- **Payment Mode Selector:** 3 pill toggles — `UPI` (selected in `#023325`), `Cash`, `Udhar (Credit)`.
- **Action Buttons:**
  - Primary full-width button: `"Mark as Paid & New Bill"` in `#A3E635` with bold `#023325` text.
  - Secondary row (2 equal outline buttons): `"Share on WhatsApp"` (green WhatsApp icon) and `"Print Bill"` (thermal printer icon).

### 7. Products & Inventory List
- **Header:** `"Products (128)"` on left, `"+ Add Product"` button in `#023325` on right.
- **Search & Filter:** Rounded search bar `"Search name or scan barcode"` with inline scan icon. Filter chips: `All`, `Low Stock (5)` (soft amber highlight), `Loose Items`.
- **Product List Cards:** Square thumbnail placeholder, Product Name, bold Selling Price, Stock badge (`"12 left"` in `#00af66` or `"2 left"` in amber/red), and tiny barcode icon.
- **Bottom Navigation Bar:** `Products` active in `#023325`.

### 8. Daily Hisab & Sales Summary
- **Header:** `"Hisab & Reports"` with date selector pill `"Today, 22 Dec ▾"`.
- **Top Stats Grid (2 columns):** `"Total Sales: ₹12,450"` and `"Total Bills: 42"`.
- **Chart Card:** Clean 7-day sales bar chart with `#00af66` emerald bars (today's bar highlighted in `#A3E635`) on white background.
- **Payment Breakdown List:** Clean horizontal progress rows for `UPI Payments (₹8,250)`, `Cash Payments (₹4,200)`, and `Udhar / Pending (₹650)`.
- **Bottom CTA:** Outline button `"Download PDF / Excel Report"` with download icon.

### 9. Shop Settings & Future BahiPen Link
- **Profile Card:** `"Sharma Kirana Store"`, `"+91 98765 43210"`, and `"Edit"` button.
- **Grouped Menu List (white card, subtle dividers):**
  - `"UPI & Payment QR"` (Manage UPI ID)
  - `"Bluetooth Thermal Printer"` (Status: Not Connected)
  - `"Custom Barcode Labels"` (Generate stickers for loose items)
  - `"Bulk Upload (Use Web Dashboard)"` (`bahihisab.com`)
  - `"App Language"` (`English / Hinglish`)
- **Special Highlight Card (subtle `#023325` border with `#A3E635` `"Coming Soon"` badge):**
  - Title: `"Link with BahiPen"`
  - Subtitle: `"Auto-sync daily shop income & udhar to your BahiPen ledger"`
- **Bottom:** Simple `"Logout"` button in muted gray.
