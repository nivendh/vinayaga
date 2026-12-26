import { ensureSchema, requireAuth } from './_lib/db.js';

function mapInvoice(r) {
  let items = [];
  try {
    items = r.items_json ? JSON.parse(r.items_json) : [];
  } catch {
    items = [];
  }
  return {
    id: r.id,
    invoiceNo: r.invoice_no,
    date: r.date,
    companyGstin: r.company_gstin || '',
    companyAddress: r.company_address || '',
    buyerName: r.buyer_name,
    buyerPhone: r.buyer_phone || '',
    buyerAddress: r.buyer_address || '',
    buyerGstin: r.buyer_gstin || '',
    taxMode: r.tax_mode === 'igst' ? 'igst' : 'cgst_sgst',
    gstRate: Number(r.gst_rate) || 0,
    items,
    subtotal: Number(r.subtotal) || 0,
    taxAmount: Number(r.tax_amount) || 0,
    grandTotal: Number(r.grand_total) || 0,
    notes: r.notes || '',
    createdAt: r.created_at || '',
  };
}

export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;
  const db = await ensureSchema();

  if (req.method === 'GET') {
    const [rows] = await db.query('SELECT * FROM invoices ORDER BY date DESC, id DESC');
    return res.status(200).json({ invoices: rows.map(mapInvoice) });
  }

  if (req.method === 'POST') {
    const b = req.body || {};
    const buyerName = String(b.buyerName || '').trim();
    if (!buyerName) return res.status(400).json({ error: 'Buyer name is required.' });
    const items = Array.isArray(b.items) ? b.items : [];
    if (items.length === 0) return res.status(400).json({ error: 'At least one item is required.' });

    const [all] = await db.query('SELECT id FROM invoices');
    const maxNum = all.reduce((acc, r) => {
      const m = String(r.id).match(/^INV(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const id = `INV${String(maxNum + 1).padStart(3, '0')}`;
    const invoiceNo = String(b.invoiceNo || '').trim() || `VCP-${new Date().getFullYear()}-${String(maxNum + 1).padStart(3, '0')}`;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(b.date || ''))
      ? b.date
      : new Date().toISOString().slice(0, 10);
    const subtotal = Math.round(items.reduce((s, it) => s + (Number(it.amount) || 0), 0) * 100) / 100;
    const gstRate = Number(b.gstRate) || 0;
    const taxAmount = Math.round(subtotal * (gstRate / 100) * 100) / 100;
    const grandTotal = Math.round((subtotal + taxAmount) * 100) / 100;
    const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 19);

    await db.query(
      `INSERT INTO invoices
       (id, invoice_no, date, company_gstin, company_address, buyer_name, buyer_phone, buyer_address, buyer_gstin, tax_mode, gst_rate, items_json, subtotal, tax_amount, grand_total, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        invoiceNo,
        date,
        String(b.companyGstin || '').trim(),
        String(b.companyAddress || '').trim(),
        buyerName,
        String(b.buyerPhone || '').trim(),
        String(b.buyerAddress || '').trim(),
        String(b.buyerGstin || '').trim(),
        b.taxMode === 'igst' ? 'igst' : 'cgst_sgst',
        gstRate,
        JSON.stringify(items),
        subtotal,
        taxAmount,
        grandTotal,
        String(b.notes || '').trim(),
        createdAt,
      ]
    );

    const [rows] = await db.query('SELECT * FROM invoices WHERE id = ?', [id]);
    return res.status(201).json({ invoice: mapInvoice(rows[0]) });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id || '').trim();
    if (!id) return res.status(400).json({ error: 'ID is required.' });
    await db.query('DELETE FROM invoices WHERE id = ?', [id]);
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
}
