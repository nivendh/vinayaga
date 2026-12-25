import { ensureSchema, requireAuth } from './_lib/db.js';

function mapVehicleLog(r) {
  return {
    id: r.id,
    date: r.date,
    category: r.category === 'service' ? 'service' : 'diesel',
    vehicleNo: r.vehicle_no,
    liters: Number(r.liters) || 0,
    serviceType: r.service_type || '',
    workshopOrBunk: r.workshop_or_bunk || '',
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
    const [rows] = await db.query('SELECT * FROM vehicle_logs ORDER BY date DESC, id DESC');
    return res.status(200).json({ logs: rows.map(mapVehicleLog) });
  }

  if (req.method === 'POST') {
    const b = req.body || {};
    const vehicleNo = String(b.vehicleNo || '').trim();
    if (!vehicleNo) return res.status(400).json({ error: 'Vehicle number is required.' });

    const category = b.category === 'service' ? 'service' : 'diesel';
    const totalAmount = Math.max(0, Number(b.totalAmount) || 0);
    const paidAmount = Math.max(0, Number(b.paidAmount ?? totalAmount) || 0);
    const balanceAmount = Math.max(0, Math.round((totalAmount - paidAmount) * 100) / 100);

    const [all] = await db.query('SELECT id FROM vehicle_logs');
    const maxNum = all.reduce((acc, r) => {
      const m = String(r.id).match(/^VEH(\d+)$/i);
      return m ? Math.max(acc, Number(m[1])) : acc;
    }, 0);
    const id = `VEH${String(maxNum + 1).padStart(3, '0')}`;
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(String(b.date || ''))
      ? b.date
      : new Date().toISOString().slice(0, 10);
    const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 19);

    await db.query(
      `INSERT INTO vehicle_logs
       (id, date, category, vehicle_no, liters, service_type, workshop_or_bunk, total_amount, paid_amount, balance_amount, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        validDate,
        category,
        vehicleNo,
        Number(b.liters) || 0,
        String(b.serviceType || '').trim(),
        String(b.workshopOrBunk || '').trim(),
        totalAmount,
        paidAmount,
        balanceAmount,
        String(b.notes || '').trim(),
        createdAt,
      ]
    );

    const [rows] = await db.query('SELECT * FROM vehicle_logs WHERE id = ?', [id]);
    return res.status(201).json({ log: mapVehicleLog(rows[0]) });
  }

  if (req.method === 'PUT') {
    const id = String(req.query.id || req.body?.id || '').trim();
    if (!id) return res.status(400).json({ error: 'ID is required.' });
    const [rows] = await db.query('SELECT * FROM vehicle_logs WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Record not found.' });
    const cur = mapVehicleLog(rows[0]);
    const paidAmount = Math.max(0, Number(req.body?.paidAmount ?? cur.paidAmount));
    const balanceAmount = Math.max(0, Math.round((cur.totalAmount - paidAmount) * 100) / 100);
    await db.query('UPDATE vehicle_logs SET paid_amount=?, balance_amount=? WHERE id=?', [
      paidAmount,
      balanceAmount,
      id,
    ]);
    return res.status(200).json({ log: { ...cur, paidAmount, balanceAmount } });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id || '').trim();
    if (!id) return res.status(400).json({ error: 'ID is required.' });
    await db.query('DELETE FROM vehicle_logs WHERE id = ?', [id]);
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ error: 'Method not allowed' });
}
