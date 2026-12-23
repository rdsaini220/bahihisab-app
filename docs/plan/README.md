# BahiHisab Documentation Hub

> **Product:** BahiHisab (`bahihisab.com`) — Simple Scan & Bill Mobile POS, Inventory & Smart Invoice QR Platform for Indian SMBs  
> **Status:** Raw requirements, SQL blueprints & 16 UI HTML screens consolidated into master Markdown docs (ready for deep-level subfolder expansion).  
> **Monorepo:** `bahihisab-monorepo` (FastAPI, PostgreSQL, Redis, Next.js Admin, React Native Expo mobile app planned)

---

## Master Documentation Index

| Document | Purpose | Audience |
|---|---|---|
| [IDEA.md](./IDEA.md) | Vision, problem statement, solution, differentiators, monetization snapshot, future BahiPen link | Founders, Product |
| [BRD.md](./BRD.md) | Business Requirements Document (Shop App + Web + Super Admin Portal, KPIs, verticals, pricing model, risks) | Founders, Business, Ops |
| [PRD.md](./PRD.md) | Product Requirements Document (RBAC matrices, functional specs for all Shop & Admin modules, NFRs) | Product, Engineering, QA |
| [FEATURES.md](./FEATURES.md) | Master feature catalog mapped to UI screens, DB tables, feature flags, and release phases | Product, Engineering |
| [UI_UX_SPEC.md](./UI_UX_SPEC.md) | Complete inventory of all 16 HTML screens, design system tokens, navigation, and design inconsistencies to resolve | Design, Mobile, Frontend |
| [DATABASE_AND_ARCHITECTURE.md](./DATABASE_AND_ARCHITECTURE.md) | System architecture, Mermaid data-flow diagrams, and consolidated 25-table PostgreSQL schema reference | Backend, Mobile, DevOps |
| [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) | Monorepo-aware Phase 0–4 build plan (what to reuse vs build new), API list, risks, and QA gates | Engineering Leads |
| [STEP_BY_STEP_EXECUTION_AND_TESTING_PLAN.md](./STEP_BY_STEP_EXECUTION_AND_TESTING_PLAN.md) | Complete Step 0–14 production-ready build playbook with exact test cases, commands, exit gates & future-proof architecture tracker | Engineering, QA, DevOps |
| [PRODUCTION_HARDENING_AND_SCALABILITY_PLAN.md](./PRODUCTION_HARDENING_AND_SCALABILITY_PLAN.md) | Pre-mobile Pack A–F hardening roadmap fixing admin auth unification, `/categories` 404s, quota/worker/secret wiring, real-PG E2E/concurrency tests & CI/CD | Engineering, QA, DevOps |
| [BASE_ARCHITECTURE_AND_CLEANUP_PLAN.md](./BASE_ARCHITECTURE_AND_CLEANUP_PLAN.md) | Deep audit of current repo: exact files/tables/modules to KEEP / ADAPT / REMOVE, target folder tree, global mixins, configs & core shared logic | Architecture, Backend, Frontend |

---

## Raw Source Files (Preserved Unmodified)

| File | Description |
|---|---|
| [BahiHisab Bill App Plan.pdf](../row/BahiHisab%20Bill%20App%20Plan.pdf) | Original exported planning conversation (PDF) |
| [BahiHisab Bill App Plan.docx](../row/BahiHisab%20Bill%20App%20Plan.docx) | Original exported planning conversation (DOCX — 10 prompts covering idea, UI, BRD/PRD, DB, architecture, subscriptions, admin) |
| [code.md](../row/code.md) | Original 9-screen Stitch AI mobile UI prompt |
| [code (1).md](../row/code%20%281%29.md) | Original Shop App BRD, PRD & Technical Spec |
| [code (2).md](../row/code%20%282%29.md) | Original Super Admin Portal BRD, PRD & SQL Spec |
| [code.sql](../row/code.sql) | Core tables: `users`, `shops`, `shop_members` |
| [code (1).sql](../row/code%20%281%29.sql) | Catalog & stock: `products`, `product_batches`, `stock_movements` |
| [code (2).sql](../row/code%20%282%29.sql) | Billing & QR: `invoices`, `invoice_items`, `invoice_qr_tokens` |
| [code (3).sql](../row/code%20%283%29.sql) | Purchases & waste: `purchases`, `purchase_items`, `waste_logs` |
| [code (4).sql](../row/code%20%284%29.sql) | Event outbox: `integration_outbox` |
| [code (5).sql](../row/code%20%285%29.sql) | Core PostgreSQL indexes |
| [code (6).sql](../row/code%20%286%29.sql) | Subscription tables: `plans`, `plan_prices`, `features`, `plan_features`, `shop_subscriptions`, `subscription_payments`, `shop_usage_counters` |
| [ui/bahihisab_design_system.md](../ui/bahihisab_design_system.md) | Master Design System tokens (`#07382D`, `#00AF66`, `#A3E635`, Roboto) |
| [ui/](../ui/) | 16 complete mobile screen prototypes (`screen.png` + `code.html`) |

---

## Planned Deep-Level Subfolder Structure (Next Step)

Once these master docs are reviewed and decisions finalized, we will expand into deep-level specs inside subfolders:

```text
docs/
├── README.md
├── IDEA.md
├── BRD.md
├── PRD.md
├── FEATURES.md
├── UI_UX_SPEC.md
├── DATABASE_AND_ARCHITECTURE.md
├── IMPLEMENTATION_PLAN.md
├── 01-product/           # User journeys, edge cases, vertical rules (Kirana/Medical/Garments/Hardware)
├── 02-architecture/      # Offline sync protocol, Smart JSON QR v1.0 spec, OCR pipeline, Security & RBAC
├── 03-database/          # Final Alembic-ready schema, ERD, indexing, tenant isolation, migrations
├── 04-api/               # OpenAPI contracts per module (auth, shops, products, invoices, sync, ocr, admin)
├── 05-mobile-app/        # Screen-by-screen specs, WatermelonDB schema, scanner & ESC/POS printer specs
├── 06-web-and-admin/     # Shop Web Dashboard & Super Admin portal module specs
└── 07-qa-and-launch/     # Test plans, pilot shop checklist, release hardening, pricing launch checklist
```

---

## Key Open Decisions Before Deep-Level Design

1. **Design Token Alignment:** Confirm `Roboto` + `#07382D` / `#F4F4F5` / `#E4E4E7` (`ui/bahihisab_design_system.md`) vs `Inter` + `#023325` / `#F8FAFC` / `#E2E8F0` (`code.md`).
2. **Database Strategy:** Confirm whether BahiHisab uses a **dedicated isolated PostgreSQL DB** (recommended in `code (1).md`) or new `shop_*` tables alongside existing monorepo models.
3. **Auth Identifier:** Current monorepo supports email/phone + password/OTP; BahiHisab mobile designs use **4-digit mobile OTP** as primary login. Confirm final auth flow and OTP provider (MSG91).
4. **QR & Invoice Privacy:** Confirm Smart JSON Invoice QR encryption key strategy and public vs authenticated preview policy for `https://bahihisab.com/i/<short_token>`.
5. **Exact Pricing Numbers:** Define INR pricing for `Free`, `Starter`, `Pro`, and `Enterprise` across `0, 1, 3, 6, 9, 12` month durations.
