import type { Purchase } from '@/types/pos';

function esc(value?: string | number | null): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function money(val?: string | number | null): string {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return '₹0.00';
  return `₹${Math.abs(n).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Generates a print/PDF-ready HTML Purchase Voucher matching PurchaseBahiKhataView.
 * Uses a distinct inward blue/indigo palette (or crimson for purchase returns)
 * so Purchase Bills stand apart from outward Sale Invoices.
 */
export function buildPurchaseReceiptHtml(purchase: Purchase, shopName?: string | null): string {
  const isReturn = purchase.doc_type === 'purchase_return';
  const accent = isReturn ? '#C44343' : '#07382D';
  const accentSoft = isReturn ? '#FEF2F2' : '#F1F5F3';
  const due = Number(purchase.due_amount ?? 0);
  const paid = Number(purchase.paid_amount ?? 0);
  const isPaid = purchase.payment_status === 'paid' || (!isReturn && due <= 0 && paid > 0);
  const statusLabel = isReturn
    ? 'RETURN'
    : isPaid
      ? 'PAID'
      : paid > 0 && due > 0
        ? 'PARTIAL'
        : 'UNPAID';
  const statusColor = isReturn ? '#C44343' : isPaid ? '#00AF66' : '#866D0B';
  const billDate = purchase.invoice_date || purchase.created_at?.slice(0, 10) || '—';
  const billNo = purchase.invoice_no || purchase.id.slice(0, 8).toUpperCase();
  const title = isReturn ? 'PURCHASE RETURN • वापसी पर्ची' : 'PURCHASE VOUCHER • खरीद पर्ची';

  const rowsHtml =
    purchase.items.length === 0
      ? `<tr><td colspan="4" style="text-align:center;color:#6B7280;padding:18px;">No line items recorded.</td></tr>`
      : purchase.items
          .map((item, idx) => {
            const meta = [
              item.batch_number ? `Batch: ${esc(item.batch_number)}` : '',
              item.expiry_date ? `Exp: ${esc(item.expiry_date)}` : '',
            ]
              .filter(Boolean)
              .join(' • ');
            return `
              <tr>
                <td>
                  <div style="font-weight:600;color:#111827;">${idx + 1}. ${esc(item.name_extracted)}</div>
                  ${meta ? `<div style="font-size:10px;color:#6B7280;margin-top:2px;">${meta}</div>` : ''}
                </td>
                <td class="num">${esc(Number(item.qty))}</td>
                <td class="num">${esc(Number(item.purchase_price).toLocaleString('en-IN', { maximumFractionDigits: 2 }))}</td>
                <td class="num bold">${esc(money(item.line_total))}</td>
              </tr>`;
          })
          .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background:#F3F4F6; margin:0; padding:24px; color:#111827; }
    .voucher { max-width:520px; margin:0 auto; background:#FFFFFF; border:1px solid ${accent}; border-top:6px solid ${accent}; border-radius:12px; overflow:hidden; }
    .inner { padding:18px 20px; }
    .banner { background:${accentSoft}; color:${accent}; padding:8px 12px; border-radius:8px; display:flex; justify-content:space-between; align-items:center; font-size:11px; font-weight:800; letter-spacing:0.5px; margin-bottom:14px; }
    .pill { border:1px solid ${accent}; border-radius:4px; padding:2px 6px; font-size:9px; }
    .head { display:flex; justify-content:space-between; gap:12px; }
    .label { font-size:9px; font-weight:700; color:#6B7280; letter-spacing:0.5px; }
    .supplier { font-size:18px; font-weight:800; color:${accent}; margin:3px 0 4px; }
    .meta { font-size:11px; color:#4B5563; line-height:1.5; }
    .stamp { display:inline-block; margin-top:6px; border:1px solid ${statusColor}; color:${statusColor}; background:${statusColor}14; padding:2px 8px; border-radius:4px; font-size:10px; font-weight:800; letter-spacing:0.5px; }
    .strip { margin:14px 0; padding:7px 10px; background:#F8FAFC; border-top:1px solid ${accent}; border-bottom:1px solid ${accent}; display:flex; justify-content:space-between; font-size:11px; }
    table { width:100%; border-collapse:collapse; }
    th { text-align:left; font-size:10px; text-transform:uppercase; color:${accent}; border-bottom:1.5px solid ${accent}; padding:6px 4px; }
    th.num, td.num { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
    td { padding:8px 4px; font-size:12px; border-bottom:1px dashed #CBD5E1; vertical-align:top; }
    tr:last-child td { border-bottom:none; }
    .bold { font-weight:700; color:#111827; }
    .totals { margin-top:10px; border-top:1.5px solid ${accent}; border-bottom:1.5px solid ${accent}; padding:10px 0; }
    .trow { display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px; font-variant-numeric:tabular-nums; }
    .grand { font-size:16px; font-weight:800; color:${accent}; margin-bottom:6px; }
    .footer-note { margin-top:12px; display:flex; justify-content:space-between; font-size:11px; color:#6B7280; }
    .brand { background:#F8FAFC; text-align:center; padding:10px; font-size:11px; font-weight:700; color:#4B5563; border-top:1px solid #E5E7EB; }
  </style>
</head>
<body>
  <div class="voucher">
    <div class="inner">
      <div class="banner">
        <span>${esc(title)}</span>
        <span class="pill">${esc(purchase.ocr_status === 'confirmed' ? 'STOCK IN' : purchase.ocr_status.toUpperCase())}</span>
      </div>
      <div class="head">
        <div>
          <div class="label">FROM SUPPLIER / विक्रेता</div>
          <div class="supplier">${esc(purchase.supplier_name || 'Supplier Bill')}</div>
          <div class="meta">
            ${purchase.supplier_phone ? `Mob: ${esc(purchase.supplier_phone)}<br/>` : ''}
            ${purchase.supplier_gstin ? `GSTIN: ${esc(purchase.supplier_gstin)}` : ''}
          </div>
        </div>
        <div style="text-align:right;">
          <div style="background:#F8FAFC;color:${accent};font-weight:800;font-size:11px;padding:3px 7px;border-radius:4px;display:inline-block;">#${esc(billNo)}</div>
          <div class="meta" style="margin-top:5px;font-weight:700;color:#111827;">Date: ${esc(billDate)}</div>
          <div class="stamp">${esc(statusLabel)}</div>
        </div>
      </div>
      <div class="strip">
        <span><strong>Billed To:</strong> ${esc(shopName || 'My Shop')}</span>
        <span style="color:#6B7280;">${purchase.items.length} item(s)</span>
      </div>
      <table>
        <thead>
          <tr>
            <th>विवरण / Item</th>
            <th class="num">Qty</th>
            <th class="num">Rate</th>
            <th class="num">Amt</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="totals">
        <div class="trow grand">
          <span>${isReturn ? 'कुल वापसी / Return Total' : 'कुल खरीद / Bill Total'}</span>
          <span>${esc(money(purchase.total_amount))}</span>
        </div>
        ${
          !isReturn
            ? `<div class="trow"><span style="color:#4B5563;">Paid Amount (जमा)</span><span style="color:#00AF66;font-weight:700;">${esc(money(paid))}</span></div>
               <div class="trow"><span style="font-weight:700;color:${due > 0 ? '#866D0B' : '#4B5563'};">Balance Due</span><span style="font-weight:700;color:${due > 0 ? '#866D0B' : '#4B5563'};">${esc(money(due))}</span></div>`
            : ''
        }
      </div>
      <div class="footer-note">
        <span>Received: <strong>${esc(shopName || 'Shop')}</strong></span>
        <span>Inward Record</span>
      </div>
    </div>
    <div class="brand">
      RECORDED ON <span style="color:#07382D;font-weight:800;">Bahi</span><span style="color:#00AF66;font-weight:800;">Hisab</span>
    </div>
  </div>
</body>
</html>`;
}
