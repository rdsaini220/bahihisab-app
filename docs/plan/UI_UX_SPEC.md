# BahiHisab — UI/UX Spec & Screen Inventory

> Consolidated from [ui/bahihisab_design_system.md](../ui/bahihisab_design_system.md), [code.md](../row/code.md), and all **16 HTML prototype screens** inside [`docs/ui/`](../ui/).

---

## 1. Master Design System Tokens

*(Source: `docs/ui/bahihisab_design_system.md` — Groww-inspired high-contrast light mode)*

| Token | Value | Usage |
|---|---|---|
| `background` | `#FFFFFF` | Pure white page canvas |
| `surface` | `#F4F4F5` | Cards, muted containers |
| `border` | `#E4E4E7` | Low-contrast `1px` outlines |
| `primary` / `emerald-dark` | `#07382D` | Hero summary card, dark headers, high-contrast badges |
| `emerald` | `#00AF66` | Primary CTAs, active nav, brand accent, chart bars |
| `emerald-soft` | `#E6F7EF` | Tinted emerald badges & soft strips |
| `highlight` | `#A3E635` | Urgent CTAs (*Scan & Create Bill*, *Mark Paid & New Bill*), scanner brackets, today's bar — **always pair with `#07382D` text/icons** |
| `on-background` | `#09090B` | Primary text |
| `text-secondary` | `#52525B` | Secondary labels & metadata |
| `success` / soft | `#0B8057` / `#E7FAF3` | Paid, in stock, verified |
| `warning` / soft | `#866D0B` / `#FEF9C3` | Low stock, expiring soon |
| `error` / soft | `#C44343` / `#FEECEC` | Out of stock, waste/damage, expired |
| `info` / soft | `#1474BA` / `#E8F5FE` | Neutral highlights |

- **Typography:** `Roboto` (with **`tabular-nums`** mandatory for all `₹` amounts, bill numbers, quantities, timestamps).
- **Spacing & Viewport:** `9:16` portrait (`390px` base), `4px/8px` grid, `16px` page margin, `88px` bottom padding on tabbed screens (clears center Scan FAB), minimum **`48px`** touch targets.
- **Shapes:** `12px–16px` card/button radii, `9999px` pill chips/badges/toggles.
- **Motion:** State change `100ms ease-out`, sheet enter `220ms`, sheet exit `150ms`.

---

## 2. Complete Screen Inventory (16 HTML Screens in `docs/ui/`)

| # | Folder / Screen | Title | Key Components & Interactive Elements | Primary CTA / Output |
|---|---|---|---|---|
| 1 | [1._login_otp_verification](../ui/1._login_otp_verification/code.html) | Login & OTP Verification | Brand mark, tagline, `+91` mobile input card, trust footer (`Works Offline`) | `Send OTP` → OTP verification step |
| 2 | [2._business_type_shop_setup](../ui/2._business_type_shop_setup/code.html) | 1-Minute Shop Setup | Progress bar (`100%`), 5 business-type selector cards (`Kirana`, `Medical`, `Garments`, `Hardware`, `General`), Shop Name, optional GSTIN, optional UPI ID | `Start Using BahiHisab →` |
| 3 | [3._home_dashboard](../ui/3._home_dashboard/code.html) | Home Dashboard | Shop header + bell/profile, Dark green hero sales card (`₹`, Bills, UPI, Cash, alert pills), `#A3E635` Scan CTA, 6 Quick Action tiles, Recent Bills list, Bottom Nav | `Scan & Create Bill` |
| 4 | [4._barcode_scanner_live_cart](../ui/4._barcode_scanner_live_cart/code.html) | Barcode Scanner & Live Cart | Top camera viewfinder (`#A3E635` brackets, flash, manual barcode), floating scan toast, bottom sheet cart (`+ Quick Add`, qty `- / +`, line totals), sticky total bar | `Generate Bill` |
| 5a | [5._quick_add_item_modal](../ui/5._quick_add_item_modal/code.html) | Quick Add Item Modal | Bottom sheet overlay on billing screen, search loose item, chips (`Sugar`, `Dal`, `Rice`, `Loose Item`), big `₹ Price`, optional name, qty pills (`1`, `2`, `5`, `0.5 kg`, `1 kg`) | `Add to Bill` |
| 5b | [5._purchase_bill_photo_scan](../ui/5._purchase_bill_photo_scan/code.html) | Purchase Bill Photo Scan | `AI OCR` badge, captured bill thumbnail + `Re-take`, extracted invoice details (Supplier, Invoice No., Date, Total), selectable detected item cards (Qty, Buy, MRP, Exp) | `Save Purchase & Update Stock` |
| 6 | [6._checkout_smart_invoice_qr](../ui/6._checkout_smart_invoice_qr/code.html) | Checkout & Dynamic UPI / Smart QR | Ready banner (`Invoice #1043 Ready`, `₹`), **dual tabs**: `Pay via UPI` & `Smart Invoice QR` (Encrypted & Verified badge), Payment Mode pills (`UPI`, `Cash`, `Udhar`), secondary actions (`Share WhatsApp`, `Print Bill`, `Download PDF`) | `Mark Paid & New Bill` |
| 7 | [7._smart_add_product](../ui/7._smart_add_product/code.html) | Smart Add Product | Dynamic mode chip (`Kirana Mode`), barcode input + Scan button, Name, Category chips, Purchase/Selling/MRP, Stock & Low Stock Alert, adaptive vertical section (`Loose toggle`, `Expiry`, `Batch`; notes adapt for Medical/Garments/Hardware) | `Save Product` |
| 8 | [8._products_inventory_hub](../ui/8._products_inventory_hub/code.html) | Products & Inventory Hub | Header count + `Add`, search with inline scan icon, filter chips (`All`, `Low Stock`, `Expiring Soon`, `Out of Stock`, `Waste / Damaged`), product cards with price, stock/expiry badge & overflow menu, Bottom Nav | `+ Add` / Tap card / Filter |
| 9 | [9._expiring_soon_out_of_stock](../ui/9._expiring_soon_out_of_stock/code.html) | Stock Alerts | Active alert count badge, 3 tabs (`Expiring Soon`, `Out of Stock`, `Low Stock`), urgency rows with expiry countdown & quick actions (`Mark Discount`, `Move to Waste`, `Restock`) | Action per SKU |
| 10 | [10._damaged_waste_stock_entry](../ui/10._damaged_waste_stock_entry/code.html) | Record Waste / Damage | Search/scan item, selected product cost card, reason selector (`Expired`, `Damaged`, `Leaked / Spoiled`, `Theft / Missing`), qty stepper, live **Estimated Stock Loss Value** (`qty × cost`), remark input | `Deduct from Stock` |
| 11 | [11._reports_analytics](../ui/11._reports_analytics/code.html) | Reports & Hisab | Period selector (`This Week ▾`), 2×2 KPI grid (`Total Sales`, `Net Profit`, `Purchase Bills`, `Waste Loss`), 7-day bar chart (`+14% vs last week`), drill-down report links, Bottom Nav | `Export Report (PDF / Excel)` |
| 12 | [12._invoice_designer](../ui/12._invoice_designer/code.html) | Invoice Designer | Live invoice preview card (items, total, Smart QR, footer), Template Style (`Thermal 58mm`, `Standard A4`, `Minimal`), 5 element toggles, 4 accent color swatches, custom footer input | `Save Invoice Design` |
| 13 | [13._team_multi_role_management](../ui/13._team_multi_role_management/code.html) | Team & Roles | Owner card, staff list with role pills & edit button, `+ Add Staff`, compact Role Permissions Summary matrix (`Create Bills`, `Edit Stock`, `View Reports`) | `+ Add Staff` |
| 14 | [14._shop_settings_preferences](../ui/14._shop_settings_preferences/code.html) | Settings & BahiPen Link | Shop profile card (`Edit`), grouped menu (Business Type, Team, Invoice Designer, Smart JSON QR, UPI & QR, BT Thermal Printer, Bulk Excel Upload, App Language), **`Link with BahiPen` (`Coming Soon`)** highlight card, `Logout`, Bottom Nav | Edit / Navigate / Logout |
| 15 | [15._scan_external_invoice_qr](../ui/15._scan_external_invoice_qr/code.html) | Scan Supplier Invoice QR | Camera viewfinder + flash + `Import from Gallery`, verified `Valid BahiHisab JSON Invoice` preview card (Supplier, Invoice #, Date, Total, item breakdown) | `Import All Items to Inventory` |

---

## 3. Navigation Structure (Bottom Nav Bar)

Displayed on primary hub screens (`3`, `8`, `11`, `14`):
1. **Home** (`3._home_dashboard`)
2. **Stock** (`8._products_inventory_hub`)
3. **Scan** (elevated center FAB → `4._barcode_scanner_live_cart`)
4. **Reports** (`11._reports_analytics`)
5. **Settings** (`14._shop_settings_preferences`)

*(Sub-screens use a top back arrow and hide the bottom nav bar to maximize canvas space.)*

---

## 4. Design Inconsistencies Found (Resolve Before Coding)

| # | Area | `docs/code.md` (Prompt) | `docs/ui/` (Actual HTML / Design System) | Recommendation |
|---|---|---|---|---|
| 1 | **Font family** | `Inter` | `Roboto` | Standardize on **`Roboto`** (matches HTML screens & native Android feel) or align with `admin-web` (`Inter`). |
| 2 | **Primary Dark Green & Neutral Palette** | `#023325`, `#F8FAFC`, `#E2E8F0` | `#07382D`, `#F4F4F5`, `#E4E4E7` | Adopt **`docs/ui/bahihisab_design_system.md`** tokens (`#07382D`, `#00AF66`, `#A3E635`, `#F4F4F5`, `#E4E4E7`) across mobile & web. |
| 3 | **Bottom Nav Labels** | `Home`, `Products`, `Scan`, `Hisab`, `Settings` | `Home`, `Stock`, `Scan`, `Reports`, `Settings` | Use `Home`, `Stock`, `Scan`, `Reports`, `Settings` (clearer & matches all 4 HTML screens). |
| 4 | **Duplicate Prefix `5.`** | — | Both `5._quick_add_item_modal` and `5._purchase_bill_photo_scan` start with `5.` | Rename numbering in deep-level mobile docs (e.g., `05_quick_add_modal`, `16_purchase_bill_ocr`). |
| 5 | **Waste Reason Enum** | `expired`, `damaged`, `leaked`, `other` (in SQL) | `Expired`, `Damaged`, `Leaked / Spoiled`, `Theft / Missing` (in Screen 10) | Add `'theft'` to `waste_logs.reason` CHECK constraint before migration! |
| 6 | **Invoice Designer Presets** | `Thermal 58mm/80mm`, `A4 GST`, `WhatsApp Compact` | `Thermal 58mm`, `Standard A4`, `Minimal` | Support all 4–5 presets cleanly via `invoice_config_json.template`. |
| 7 | **Missing Prototype Screens** | OTP verify step, All Bills list, Single Bill detail/void, Udhar customer list, Subscription/Upgrade sheet, Staff Invite/Edit modal, Printer pairing sheet, Notifications | Not yet generated as HTML | Design in Phase 1/2 deep-level UI specs. |
| 8 | **Share QR Poster Tile** | Present on Home in `code.md` | Replaced by richer 6-tile grid on Home in `3._home_dashboard` | Keep `Share QR Poster` inside `UPI & Payment QR` settings or top overflow action. |
