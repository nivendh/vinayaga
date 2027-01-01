import { ensureSchema, requireAuth } from './_lib/db.js';

function mapProcurement(r) {
  return {
    id: r.id,
    date: r.date,
    supplierName: r.supplier_name,
    supplierPhone: r.supplier_phone || '',
    place: r.place || '',
    quantity: Number(r.quantity) || 0,
    unit: r.unit || 'Tons',
    rate: Number(r.rate) || 0,
    totalAmount: Number(r.total_amount) || 0,
    paidAmount: Number(r.paid_amount) || 0,
    balanceAmount: Number(r.balance_amount) || 0,
    notes: r.notes || '',
    createdAt: r.created_at || '',
  };
}

export default async function handler(req, res) {
  if (!requireAuth(req, res)) return;
  const db = await ensureSchema();

  if (req.method === 'GET') {
    const [rows] = await db.query('SELECT * FROM procurements ORDER BY date DESC, id DESC');
    return res.status(200).json({ procurements: rows.map(mapProcurement) });
  }

  if (req.method === 'POST') {
    const b = req.body || {};
    const supplierName = String(b.supplierName || '').trim();
    if (!supplierName) return res.status(400).json({ error: 'Supplier name is required.' });

    const quantity = Number(b.quantity) || 0;
    const totalAmount = Math.max(
      0,
      Math.round(
        (b.totalAmount !== undefined && Number(b.totalAmount) > 0
          ? Number(b.totalAmount)
          : Number(b.rate) || 0) * 100
      ) / 100
    );
    const rate = 0;
    const paidAmount = Math.max(0, Number(b.paidAmount) || 0);
    const balanceAmount = Math.max(0, Math.round((totalAmount - paidAmount) * 100) / 100);

    const [all] = await db.query('SELECT id FROM procurements');
    const maxNum = all.reduce((acc, r) => {
      const m = String(r.id).match(/^HSK(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const id = `HSK${String(maxNum + 1).padStart(3, '0')}`;
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(String(b.date || ''))
      ? b.date
      : new Date().toISOString().slice(0, 10);
    const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 19);

    await db.query(
      `INSERT INTO procurements
       (id, date, supplier_name, supplier_phone, place, quantity, unit, rate, total_amount, paid_amount, balance_amount, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        validDate,
        supplierName,
        String(b.supplierPhone || '').trim(),
        String(b.place || '').trim(),
        quantity,
        String(b.unit || 'Tons').trim(),
        rate,
        totalAmount,
        paidAmount,
        balanceAmount,
        String(b.notes || '').trim(),
        createdAt,
      ]
    );

    const [rows] = await db.query('SELECT * FROM procurements WHERE id = ?', [id]);
    return res.status(201).json({ procurement: mapProcurement(rows[0]) });
  }

  if (req.method === 'PUT') {
    const id = String(req.query.id || req.body?.id || '').trim();
    if (!id) return res.status(400).json({ error: 'ID is required.' });
    const [rows] = await db.query('SELECT * FROM procurements WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Record not found.' });
    const cur = mapProcurement(rows[0]);
    const paidAmount = Math.max(0, Number(req.body?.paidAmount ?? cur.paidAmount));
    const balanceAmount = Math.max(0, Math.round((cur.totalAmount - paidAmount) * 100) / 100);
    await db.query('UPDATE procurements SET paid_amount=?, balance_amount=? WHERE id=?', [
      paidAmount,
      balanceAmount,
      id,
    ]);
    return res.status(200).json({ procurement: { ...cur, paidAmount, balanceAmount } });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id || '').trim();
    if (!id) return res.status(400).json({ error: 'ID is required.' });
    await db.query('DELETE FROM procurements WHERE id = ?', [id]);
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
}
