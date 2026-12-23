# BahiHisab — Observability, Alerting & Release Runbook

> **Applies to:** `apps/api-app`, `apps/worker-app`, `apps/admin-web`, PostgreSQL, and Redis  
> **Metrics Endpoint:** `GET /api/v1/monitoring/metrics` (Prometheus format, gated by `ENABLE_METRICS=true`)  
> **Health Probe:** `GET /api/v1/health`

---

## 1. SLOs & Prometheus Alert Thresholds

| Metric / Signal | Target SLO | Warning Alert | Critical Alert | Action / Playbook |
|---|---|---|---|---|
| **HTTP 5xx Error Rate** | `< 0.1%` | `> 0.5%` (5m) | `> 1.0%` (5m) | Inspect Cloud Run logs by `X-Trace-ID`; rollback if regression |
| **Checkout Latency (`POST /invoices`)** | `p95 < 150ms` | `p95 > 350ms` | `p95 > 500ms` (5m) | Check DB lock waits (`SELECT ... FOR UPDATE`), pool saturation, slow SQL |
| **Barcode Lookup Latency** | `p95 < 15ms` (cache hit) | `p95 > 30ms` | `p95 > 100ms` (5m) | Verify Redis connectivity & hit ratio (`shop_barcode` keyspace) |
| **OCR Purchase Failure Rate** | `< 2%` | `> 5%` (15m) | `> 10%` (15m) | Check `OCR_PROVIDER` quota/API key; retry failed jobs via `/operations` |
| **Integration Outbox Lag** | `< 2 min` | `> 5 min` | `> 10 min` | Check `outbox.dispatch` worker health & partner webhook endpoint |
| **Payment Webhook Failure Rate** | `0` | `>= 1` (5m) | `>= 3` (5m) | Verify `RAZORPAY_WEBHOOK_SECRET` / `CASHFREE_SECRET_KEY` & raw-body HMAC |
| **DB Connection Pool Utilization** | `< 60%` | `> 75%` | `> 80%` (5m) | Switch `DATABASE_URL` to Transaction Pooler (`6543`); tune `DB_POOL_SIZE` |
| **Stock Ledger Mismatch Count** | `0` | — | `> 0` (immediate!) | Page on-call; halt billing mutations & run `preflight_release.py` |

---

## 2. Production Deployment & Secret Checklist

Before every production deploy (`ENVIRONMENT=production`, `STRICT_PRODUCTION_CHECKS=true`):

1. **Required Secrets (never default placeholders, `>= 32` chars):**
   - `SECRET_KEY`
   - `INTERNAL_TASK_SECRET`
   - `QR_ENCRYPTION_KEY` (AES-256-GCM Smart JSON Invoice QR `v1.0`)
   - `DOCS_PASSWORD` (or set `DOCS_ENABLED=false`)
   - `PAYMENT_PROVIDER`:
     - `razorpay` → `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
     - `cashfree` → `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY`
   - `OCR_PROVIDER=openai` → `OPENAI_API_KEY`
   - `CACHE_PROVIDER=redis`, `REDIS_URL`, `ENABLE_RATE_LIMIT=true`, `STORAGE_PROVIDER` (`S3`/`R2`/`GCS`)
   - `CORS_ORIGINS`: restrict explicitly to `https://admin.bahihisab.com` (never `*` in prod)
2. **Database Migration & Preflight:**
   ```bash
   cd packages/db && uv run alembic upgrade head && uv run alembic check
   cd apps/api-app && uv run python scripts/preflight_release.py
   ```
   Confirm `READY (0 critical preflight blockers)`, `Invalid Indexes: 0`, and `Stock Mismatches: 0`.
3. **Worker Scheduled Jobs (Cloud Scheduler / Cron → `worker-app`):**
   - `outbox.dispatch` — every `1 min`
   - `subscription.sweep_expired` — hourly
   - `ocr.extract_purchase` — triggered on-demand by `POST /api/v1/purchases/ocr?async=true`

---

## 3. Backup & Restore Drill

### Take Backup
```bash
pg_dump -Fc --no-owner --no-acl "$DATABASE_URL" -f "bahihisab_$(date +%Y%m%d_%H%M%S).dump"
```

### Verify Restore into Scratch Database
```bash
createdb bahihisab_restore_check
pg_restore --no-owner --no-acl -d bahihisab_restore_check bahihisab_*.dump
psql -d bahihisab_restore_check -c "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1;"
dropdb bahihisab_restore_check
```

---

## 4. `apps/mobile` Go-Live Contract

- **Auth:** `/api/v1/auth/otp/send`, `/api/v1/auth/otp/verify`, `/api/v1/auth/switch-shop`, `/api/v1/auth/refresh`
- **Catalog & Billing:** `/api/v1/shops/*`, `/api/v1/products/*` (Redis barcode lookup), `/api/v1/invoices/*` (FEFO, Smart QR `v1.0`, UPI URI, printable `58mm`/`80mm`/`a4`/`minimal` HTML receipts)
- **Offline Sync:** `/api/v1/sync/push` (max 100 ops, `client_sync_id` idempotency) & `/api/v1/sync/pull?since=`
- **Operations:** `/api/v1/inventory/alerts`, `/api/v1/waste-logs`, `/api/v1/reports/*`, `/api/v1/purchases/*` (`?async=true` OCR), `/api/v1/subscriptions/*` (`Idempotency-Key` checkout)
